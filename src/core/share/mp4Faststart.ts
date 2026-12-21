// Turns the MP4 that a phone's MediaRecorder writes into a plain MP4 that every app reads right.
//
// Why: Chrome / Android WebView MediaRecorder writes a *fragmented* MP4 (moov with no samples and
// duration 0, then many moof + mdat pieces), because it streams the file while recording.
// Players that read the whole file (Chrome, VLC, Telegram) play it fully, but WhatsApp's video
// screen reads the length from the header and sends only the first piece, about 1 second.
// This file rewrites the same frames (no re-encoding, so it is fast on low-end phones) into one
// moov with the full sample tables and the real duration, placed before the data ("faststart").

type Box = { type: string; start: number; headerSize: number; size: number };

const MAX_U32 = 0xffffffff;

function readBoxes(buf: Uint8Array, view: DataView, from: number, to: number): Box[] {
  const out: Box[] = [];
  let p = from;
  while (p + 8 <= to) {
    let size = view.getUint32(p);
    const type = String.fromCharCode(buf[p + 4], buf[p + 5], buf[p + 6], buf[p + 7]);
    let headerSize = 8;
    if (size === 1) {
      if (p + 16 > to) break;
      size = Number(view.getBigUint64(p + 8));
      headerSize = 16;
    } else if (size === 0) {
      size = to - p;
    }
    if (size < headerSize || p + size > to) {
      // A box cut short at the end of the file (recording stopped mid-write): keep what is whole.
      break;
    }
    out.push({ type, start: p, headerSize, size });
    p += size;
  }
  return out;
}

function child(buf: Uint8Array, view: DataView, box: Box | undefined, type: string, skip = 0): Box | undefined {
  if (!box) return undefined;
  return readBoxes(buf, view, box.start + box.headerSize + skip, box.start + box.size).find((b) => b.type === type);
}

function children(buf: Uint8Array, view: DataView, box: Box, type: string, skip = 0): Box[] {
  return readBoxes(buf, view, box.start + box.headerSize + skip, box.start + box.size).filter((b) => b.type === type);
}

function body(box: Box): number {
  return box.start + box.headerSize;
}

// ── writing ──────────────────────────────────────────────────────────────────

class Writer {
  private parts: Uint8Array[] = [];
  length = 0;
  push(bytes: Uint8Array): void {
    this.parts.push(bytes);
    this.length += bytes.length;
  }
  concat(): Uint8Array {
    const out = new Uint8Array(this.length);
    let p = 0;
    for (const part of this.parts) {
      out.set(part, p);
      p += part.length;
    }
    return out;
  }
}

function u32(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n >>> 0);
  return b;
}

function u64(n: number): Uint8Array {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, BigInt(Math.max(0, Math.round(n))));
  return b;
}

function fourcc(type: string): Uint8Array {
  return new Uint8Array([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)]);
}

function makeBox(type: string, ...content: Uint8Array[]): Uint8Array {
  const len = content.reduce((s, c) => s + c.length, 0) + 8;
  const out = new Uint8Array(len);
  out.set(u32(len), 0);
  out.set(fourcc(type), 4);
  let p = 8;
  for (const c of content) {
    out.set(c, p);
    p += c.length;
  }
  return out;
}

function fullBox(type: string, version: number, flags: number, ...content: Uint8Array[]): Uint8Array {
  return makeBox(type, u32(((version & 0xff) << 24) | (flags & 0xffffff)), ...content);
}

function u32Table(values: number[]): Uint8Array {
  const b = new Uint8Array(values.length * 4);
  const v = new DataView(b.buffer);
  values.forEach((n, i) => v.setUint32(i * 4, n >>> 0));
  return b;
}

function u64Table(values: number[]): Uint8Array {
  const b = new Uint8Array(values.length * 8);
  const v = new DataView(b.buffer);
  values.forEach((n, i) => v.setBigUint64(i * 8, BigInt(n)));
  return b;
}

// ── reading the fragmented file ──────────────────────────────────────────────

type Sample = { offset: number; size: number; duration: number; sync: boolean; cto: number; dts: number };

type Track = {
  id: number;
  trak: Box;
  timescale: number;
  trex: { duration: number; size: number; flags: number };
  samples: Sample[];
  nextDts: number | null;
};

function isSyncFlags(flags: number): boolean {
  // sample_is_non_sync_sample is bit 16 of the sample flags.
  return (flags & 0x00010000) === 0;
}

export type Mp4Shape = {
  /** 'fragmented' = moof pieces; 'moov-last' = plain file with the header at the end; 'ok' = plain, header first. */
  kind: 'fragmented' | 'moov-last' | 'ok';
  /** Duration that the header promises, in seconds (0 when it says nothing). */
  headerDurationSec: number;
};

/** Looks at the top-level boxes only. null when the bytes are not an MP4 / MOV. */
export function inspectMp4(bytes: Uint8Array): Mp4Shape | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const top = readBoxes(bytes, view, 0, bytes.length);
  if (!top.length || top[0].type !== 'ftyp') return null;
  const moov = top.find((b) => b.type === 'moov');
  if (!moov) return null;
  const mvhd = child(bytes, view, moov, 'mvhd');
  let headerDurationSec = 0;
  if (mvhd) {
    const p = body(mvhd);
    const v1 = bytes[p] === 1;
    const timescale = view.getUint32(p + (v1 ? 20 : 12));
    const dur = v1 ? Number(view.getBigUint64(p + 24)) : view.getUint32(p + 16);
    headerDurationSec = timescale ? dur / timescale : 0;
  }
  if (top.some((b) => b.type === 'moof')) return { kind: 'fragmented', headerDurationSec };
  const mdat = top.find((b) => b.type === 'mdat');
  if (mdat && mdat.start < moov.start) return { kind: 'moov-last', headerDurationSec };
  return { kind: 'ok', headerDurationSec };
}

function readTracks(bytes: Uint8Array, view: DataView, moov: Box): Map<number, Track> | null {
  const tracks = new Map<number, Track>();
  for (const trak of children(bytes, view, moov, 'trak')) {
    const tkhd = child(bytes, view, trak, 'tkhd');
    const mdhd = child(bytes, view, child(bytes, view, trak, 'mdia'), 'mdhd');
    if (!tkhd || !mdhd) return null;
    const tp = body(tkhd);
    const id = view.getUint32(tp + (bytes[tp] === 1 ? 20 : 12));
    const mp = body(mdhd);
    const timescale = view.getUint32(mp + (bytes[mp] === 1 ? 20 : 12));
    if (!timescale) return null;
    tracks.set(id, { id, trak, timescale, trex: { duration: 0, size: 0, flags: 0 }, samples: [], nextDts: null });
  }
  const mvex = child(bytes, view, moov, 'mvex');
  if (mvex) {
    for (const trex of children(bytes, view, mvex, 'trex')) {
      const p = body(trex);
      const t = tracks.get(view.getUint32(p + 4));
      if (t) t.trex = { duration: view.getUint32(p + 12), size: view.getUint32(p + 16), flags: view.getUint32(p + 20) };
    }
  }
  return tracks.size ? tracks : null;
}

function readFragment(bytes: Uint8Array, view: DataView, moof: Box, tracks: Map<number, Track>): boolean {
  let prevDataEnd = moof.start;
  for (const traf of children(bytes, view, moof, 'traf')) {
    const tfhd = child(bytes, view, traf, 'tfhd');
    if (!tfhd) return false;
    let p = body(tfhd);
    const tfFlags = view.getUint32(p) & 0xffffff;
    const track = tracks.get(view.getUint32(p + 4));
    if (!track) return false;
    p += 8;
    let base = tfFlags & 0x20000 ? moof.start : prevDataEnd;
    if (tfFlags & 0x1) {
      base = Number(view.getBigUint64(p));
      p += 8;
    }
    if (tfFlags & 0x2) p += 4;
    let defDuration = track.trex.duration;
    let defSize = track.trex.size;
    let defFlags = track.trex.flags;
    if (tfFlags & 0x8) {
      defDuration = view.getUint32(p);
      p += 4;
    }
    if (tfFlags & 0x10) {
      defSize = view.getUint32(p);
      p += 4;
    }
    if (tfFlags & 0x20) defFlags = view.getUint32(p);

    const tfdt = child(bytes, view, traf, 'tfdt');
    let dts = track.nextDts ?? 0;
    if (tfdt) {
      const q = body(tfdt);
      dts = bytes[q] === 1 ? Number(view.getBigUint64(q + 4)) : view.getUint32(q + 4);
    }

    let dataPos = base;
    for (const trun of children(bytes, view, traf, 'trun')) {
      let q = body(trun);
      const version = bytes[q];
      const flags = view.getUint32(q) & 0xffffff;
      const count = view.getUint32(q + 4);
      q += 8;
      if (flags & 0x1) {
        dataPos = base + view.getInt32(q);
        q += 4;
      }
      let firstFlags: number | null = null;
      if (flags & 0x4) {
        firstFlags = view.getUint32(q);
        q += 4;
      }
      const perSample =
        (flags & 0x100 ? 4 : 0) + (flags & 0x200 ? 4 : 0) + (flags & 0x400 ? 4 : 0) + (flags & 0x800 ? 4 : 0);
      if (q + count * perSample > trun.start + trun.size) return false;
      for (let i = 0; i < count; i++) {
        let duration = defDuration;
        let size = defSize;
        let sFlags = i === 0 && firstFlags !== null ? firstFlags : defFlags;
        let cto = 0;
        if (flags & 0x100) {
          duration = view.getUint32(q);
          q += 4;
        }
        if (flags & 0x200) {
          size = view.getUint32(q);
          q += 4;
        }
        if (flags & 0x400) {
          sFlags = view.getUint32(q);
          q += 4;
        }
        if (flags & 0x800) {
          cto = version === 0 ? view.getUint32(q) : view.getInt32(q);
          q += 4;
        }
        if (dataPos + size > bytes.length) return false; // piece cut short: stop here, keep the rest
        track.samples.push({ offset: dataPos, size, duration, sync: isSyncFlags(sFlags), cto, dts });
        dataPos += size;
        dts += duration;
      }
    }
    track.nextDts = dts;
    prevDataEnd = dataPos;
  }
  return true;
}

/** Fills durations a recorder left as 0 from the next sample's time; the last copies the one before. */
function fixDurations(track: Track): void {
  const s = track.samples;
  for (let i = 0; i < s.length; i++) {
    if (s[i].duration > 0) continue;
    if (i + 1 < s.length && s[i + 1].dts > s[i].dts) s[i].duration = s[i + 1].dts - s[i].dts;
    else if (i > 0) s[i].duration = s[i - 1].duration;
  }
}

// ── rebuilding the header ────────────────────────────────────────────────────

function runLength(values: number[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const v of values) {
    const last = out[out.length - 1];
    if (last && last[1] === v) last[0]++;
    else out.push([1, v]);
  }
  return out;
}

/** Copy of a full box (mvhd / tkhd / mdhd) with its duration field set. */
function withDuration(bytes: Uint8Array, box: Box, duration: number, durationOffsetV0: number, durationOffsetV1: number): Uint8Array {
  const copy = bytes.slice(box.start, box.start + box.size);
  const v = new DataView(copy.buffer);
  const p = box.headerSize;
  if (copy[p] === 1) v.setBigUint64(p + durationOffsetV1, BigInt(Math.round(duration)));
  else v.setUint32(p + durationOffsetV0, Math.min(MAX_U32, Math.round(duration)));
  if (box.headerSize === 16) {
    // keep a 64-bit size header valid
    v.setUint32(0, 1);
    v.setBigUint64(8, BigInt(copy.length));
  }
  return copy;
}

function rawBox(bytes: Uint8Array, box: Box): Uint8Array {
  return bytes.slice(box.start, box.start + box.size);
}

type Chunk = { trackId: number; first: number; count: number };

function buildStbl(
  bytes: Uint8Array,
  view: DataView,
  oldStbl: Box,
  track: Track,
  chunks: Chunk[],
  chunkOffsets: number[],
  use64: boolean,
): Uint8Array | null {
  const stsd = child(bytes, view, oldStbl, 'stsd');
  if (!stsd) return null;
  const s = track.samples;
  const stts = runLength(s.map((x) => x.duration));
  const parts: Uint8Array[] = [rawBox(bytes, stsd)];
  parts.push(fullBox('stts', 0, 0, u32(stts.length), u32Table(stts.flat())));
  if (s.some((x) => x.cto !== 0)) {
    const ctts = runLength(s.map((x) => x.cto));
    const negative = s.some((x) => x.cto < 0);
    parts.push(fullBox('ctts', negative ? 1 : 0, 0, u32(ctts.length), u32Table(ctts.flat())));
  }
  if (s.some((x) => !x.sync)) {
    const sync: number[] = [];
    s.forEach((x, i) => x.sync && sync.push(i + 1));
    parts.push(fullBox('stss', 0, 0, u32(sync.length), u32Table(sync)));
  }
  const mine = chunks.map((c, i) => ({ c, i })).filter(({ c }) => c.trackId === track.id);
  const stsc: number[] = [];
  let lastCount = -1;
  mine.forEach(({ c }, i) => {
    if (c.count !== lastCount) {
      stsc.push(i + 1, c.count, 1);
      lastCount = c.count;
    }
  });
  parts.push(fullBox('stsc', 0, 0, u32(stsc.length / 3), u32Table(stsc)));
  parts.push(fullBox('stsz', 0, 0, u32(0), u32(s.length), u32Table(s.map((x) => x.size))));
  const offsets = mine.map(({ i }) => chunkOffsets[i]);
  parts.push(use64 ? fullBox('co64', 0, 0, u32(offsets.length), u64Table(offsets)) : fullBox('stco', 0, 0, u32(offsets.length), u32Table(offsets)));
  return makeBox('stbl', ...parts);
}

function rebuildMoov(
  bytes: Uint8Array,
  view: DataView,
  moov: Box,
  tracks: Track[],
  chunks: Chunk[],
  chunkOffsets: number[],
  use64: boolean,
): Uint8Array | null {
  const mvhd = child(bytes, view, moov, 'mvhd');
  if (!mvhd) return null;
  const mp = body(mvhd);
  const movieScale = view.getUint32(mp + (bytes[mp] === 1 ? 20 : 12)) || 1000;

  const startSec = Math.min(...tracks.map((t) => t.samples[0].dts / t.timescale));
  const trakBoxes: Uint8Array[] = [];
  let movieDuration = 0;
  for (const track of tracks) {
    const mediaDuration = track.samples.reduce((sum, x) => sum + x.duration, 0);
    const lateSec = track.samples[0].dts / track.timescale - startSec;
    const emptyMovie = Math.round(lateSec * movieScale);
    const mediaMovie = Math.round((mediaDuration / track.timescale) * movieScale);
    const trackMovie = emptyMovie + mediaMovie;
    movieDuration = Math.max(movieDuration, trackMovie);

    const trak = track.trak;
    const tkhd = child(bytes, view, trak, 'tkhd');
    const mdia = child(bytes, view, trak, 'mdia');
    const mdhd = child(bytes, view, mdia, 'mdhd');
    const hdlr = child(bytes, view, mdia, 'hdlr');
    const minf = child(bytes, view, mdia, 'minf');
    const stbl = child(bytes, view, minf, 'stbl');
    if (!tkhd || !mdia || !mdhd || !hdlr || !minf || !stbl) return null;

    const newStbl = buildStbl(bytes, view, stbl, track, chunks, chunkOffsets, use64);
    if (!newStbl) return null;
    const minfParts = readBoxes(bytes, view, body(minf), minf.start + minf.size).map((b) => (b.type === 'stbl' ? newStbl : rawBox(bytes, b)));
    const mdiaParts = readBoxes(bytes, view, body(mdia), mdia.start + mdia.size).map((b) => {
      if (b.type === 'mdhd') return withDuration(bytes, b, mediaDuration, 16, 24);
      if (b.type === 'minf') return makeBox('minf', ...minfParts);
      return rawBox(bytes, b);
    });

    // Edit list: an empty edit when this track starts later than the other one, and the
    // first shown frame when the frames carry composition offsets (B-frames).
    const minCto = Math.min(...track.samples.map((x) => x.cto));
    const edits: number[][] = [];
    if (emptyMovie > 0) edits.push([emptyMovie, -1]);
    if (emptyMovie > 0 || minCto !== 0) edits.push([mediaMovie, minCto]);
    const trakParts: Uint8Array[] = [withDuration(bytes, tkhd, trackMovie, 20, 28)];
    if (edits.length) {
      const entries = edits.map(([dur, mediaTime]) => {
        const e = new Uint8Array(12);
        const ev = new DataView(e.buffer);
        ev.setUint32(0, dur);
        ev.setInt32(4, mediaTime);
        ev.setUint32(8, 0x00010000); // media rate 1.0
        return e;
      });
      trakParts.push(makeBox('edts', fullBox('elst', 0, 0, u32(entries.length), ...entries)));
    }
    trakParts.push(makeBox('mdia', ...mdiaParts));
    trakBoxes.push(makeBox('trak', ...trakParts));
  }

  const moovParts: Uint8Array[] = [withDuration(bytes, mvhd, movieDuration, 16, 24)];
  for (const b of readBoxes(bytes, view, body(moov), moov.start + moov.size)) {
    if (b.type === 'trak' || b.type === 'mvhd' || b.type === 'mvex') continue;
    if (b.type === 'udta' || b.type === 'meta') moovParts.push(rawBox(bytes, b));
  }
  // Tracks first after mvhd, in their old order.
  moovParts.splice(1, 0, ...trakBoxes);
  return makeBox('moov', ...moovParts);
}

const FTYP = makeBox(
  'ftyp',
  fourcc('isom'),
  u32(0x200),
  fourcc('isom'),
  fourcc('iso2'),
  fourcc('avc1'),
  fourcc('mp41'),
);

function fromFragmented(bytes: Uint8Array, view: DataView, top: Box[]): Uint8Array | null {
  const moov = top.find((b) => b.type === 'moov');
  if (!moov) return null;
  const trackMap = readTracks(bytes, view, moov);
  if (!trackMap) return null;
  // Samples in file order, each trun of one track becomes one chunk.
  const order: Array<{ trackId: number; sample: Sample }> = [];
  for (const moof of top.filter((b) => b.type === 'moof')) {
    const before = new Map([...trackMap.values()].map((t) => [t.id, t.samples.length]));
    const ok = readFragment(bytes, view, moof, trackMap);
    for (const t of trackMap.values()) {
      for (let i = before.get(t.id) ?? 0; i < t.samples.length; i++) order.push({ trackId: t.id, sample: t.samples[i] });
    }
    if (!ok) break;
  }
  const tracks = [...trackMap.values()].filter((t) => t.samples.length > 0);
  if (!tracks.length) return null;
  tracks.forEach(fixDurations);
  if (tracks.some((t) => t.samples.some((x) => x.duration <= 0))) return null;
  order.sort((a, b) => a.sample.offset - b.sample.offset);

  const chunks: Chunk[] = [];
  const chunkSampleOffsets: number[] = []; // offsets inside the new mdat body
  let mdatBody = 0;
  let lastTrack = -1;
  let lastEnd = -1;
  for (const { trackId, sample } of order) {
    if (trackId !== lastTrack || sample.offset !== lastEnd) {
      chunks.push({ trackId, first: 0, count: 0 });
      chunkSampleOffsets.push(mdatBody);
      lastTrack = trackId;
    }
    chunks[chunks.length - 1].count++;
    mdatBody += sample.size;
    lastEnd = sample.offset + sample.size;
  }

  const bigMdat = mdatBody + 8 > MAX_U32;
  const mdatHeader = bigMdat ? 16 : 8;
  // Build once with 32-bit offsets to learn the moov size, then fill the real offsets.
  let use64 = false;
  let moovBytes: Uint8Array | null = null;
  for (let pass = 0; pass < 3; pass++) {
    const probe = rebuildMoov(bytes, view, moov, tracks, chunks, chunkSampleOffsets.map(() => 0), use64);
    if (!probe) return null;
    const dataStart = FTYP.length + probe.length + mdatHeader;
    const offsets = chunkSampleOffsets.map((o) => o + dataStart);
    if (!use64 && offsets.some((o) => o > MAX_U32)) {
      use64 = true;
      continue;
    }
    moovBytes = rebuildMoov(bytes, view, moov, tracks, chunks, offsets, use64);
    break;
  }
  if (!moovBytes) return null;

  const w = new Writer();
  w.push(FTYP);
  w.push(moovBytes);
  if (bigMdat) {
    const h = new Uint8Array(16);
    const hv = new DataView(h.buffer);
    hv.setUint32(0, 1);
    h.set(fourcc('mdat'), 4);
    hv.setBigUint64(8, BigInt(mdatBody + 16));
    w.push(h);
  } else {
    w.push(u32(mdatBody + 8));
    w.push(fourcc('mdat'));
  }
  for (const { sample } of order) w.push(bytes.subarray(sample.offset, sample.offset + sample.size));
  return w.concat();
}

/** A plain MP4 with the header at the end: move the header in front and shift the chunk offsets. */
function moveMoovFirst(bytes: Uint8Array, view: DataView, top: Box[]): Uint8Array | null {
  const moov = top.find((b) => b.type === 'moov');
  if (!moov) return null;
  const moovCopy = rawBox(bytes, moov);
  const mv = new DataView(moovCopy.buffer);
  const shift = moov.size;
  const walk = (from: number, to: number): boolean => {
    for (const b of readBoxes(moovCopy, mv, from, to)) {
      if (b.type === 'trak' || b.type === 'mdia' || b.type === 'minf' || b.type === 'stbl') {
        if (!walk(b.start + b.headerSize, b.start + b.size)) return false;
      } else if (b.type === 'stco') {
        const n = mv.getUint32(b.start + b.headerSize + 4);
        for (let i = 0; i < n; i++) {
          const at = b.start + b.headerSize + 8 + i * 4;
          const v = mv.getUint32(at) + shift;
          if (v > MAX_U32) return false;
          mv.setUint32(at, v);
        }
      } else if (b.type === 'co64') {
        const n = mv.getUint32(b.start + b.headerSize + 4);
        for (let i = 0; i < n; i++) {
          const at = b.start + b.headerSize + 8 + i * 8;
          mv.setBigUint64(at, mv.getBigUint64(at) + BigInt(shift));
        }
      }
    }
    return true;
  };
  if (!walk(moov.headerSize, moovCopy.length)) return null;
  const firstMediaBox = top.findIndex((b) => b.type !== 'ftyp');
  if (firstMediaBox < 0) return null;
  const w = new Writer();
  for (const b of top.slice(0, firstMediaBox)) w.push(rawBox(bytes, b));
  w.push(moovCopy);
  for (const b of top.slice(firstMediaBox)) if (b.type !== 'moov') w.push(rawBox(bytes, b));
  return w.concat();
}

/**
 * Returns a plain, header-first MP4 with the real duration, or null when the bytes are already
 * fine or cannot be read (then the caller keeps the original file).
 */
export function toProgressiveMp4(bytes: Uint8Array): Uint8Array | null {
  const shape = inspectMp4(bytes);
  if (!shape || shape.kind === 'ok') return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const top = readBoxes(bytes, view, 0, bytes.length);
  try {
    return shape.kind === 'fragmented' ? fromFragmented(bytes, view, top) : moveMoovFirst(bytes, view, top);
  } catch {
    return null;
  }
}
