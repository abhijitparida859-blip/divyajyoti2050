// A WebM made by MediaRecorder has no Duration in its header (it is written while recording),
// so some apps read the clip as 0–1 s long. This adds the real Duration to Segment → Info.
// Older Android WebViews (before MP4 recording) give WebM, so the share path fixes it too.

const ID_EBML = 0x1a45dfa3;
const ID_SEGMENT = 0x18538067;
const ID_INFO = 0x1549a966;
const ID_TIMECODE_SCALE = 0x2ad7b1;
const ID_DURATION = 0x4489;
const ID_CLUSTER = 0x1f43b675;
const ID_TIMECODE = 0xe7;
const ID_SIMPLE_BLOCK = 0xa3;
const ID_BLOCK_GROUP = 0xa0;
const ID_BLOCK = 0xa1;

type El = { id: number; start: number; dataStart: number; size: number; unknown: boolean };

function readId(b: Uint8Array, p: number): { id: number; len: number } | null {
  const first = b[p];
  if (first === undefined) return null;
  let len = 1;
  while (len <= 4 && !(first & (0x80 >> (len - 1)))) len++;
  if (len > 4 || p + len > b.length) return null;
  let id = 0;
  for (let i = 0; i < len; i++) id = id * 256 + b[p + i];
  return { id, len };
}

function readSize(b: Uint8Array, p: number): { size: number; len: number; unknown: boolean } | null {
  const first = b[p];
  if (first === undefined) return null;
  let len = 1;
  while (len <= 8 && !(first & (0x80 >> (len - 1)))) len++;
  if (len > 8 || p + len > b.length) return null;
  let size = first & (0xff >> len);
  let allOnes = size === 0xff >> len;
  for (let i = 1; i < len; i++) {
    size = size * 256 + b[p + i];
    if (b[p + i] !== 0xff) allOnes = false;
  }
  return { size, len, unknown: allOnes };
}

function readEl(b: Uint8Array, p: number, end: number): El | null {
  const id = readId(b, p);
  if (!id) return null;
  const sz = readSize(b, p + id.len);
  if (!sz) return null;
  const dataStart = p + id.len + sz.len;
  const size = sz.unknown ? end - dataStart : Math.min(sz.size, end - dataStart);
  return { id: id.id, start: p, dataStart, size, unknown: sz.unknown };
}

function readUint(b: Uint8Array, p: number, n: number): number {
  let v = 0;
  for (let i = 0; i < n; i++) v = v * 256 + b[p + i];
  return v;
}

/** Last block time in milliseconds-of-TimecodeScale units, from the clusters. */
function lastBlockTime(b: Uint8Array, seg: El): { last: number; step: number } {
  let last = 0;
  let step = 0;
  const segEnd = seg.dataStart + seg.size;
  let p = seg.dataStart;
  while (p < segEnd) {
    const el = readEl(b, p, segEnd);
    if (!el) break;
    if (el.id === ID_CLUSTER) {
      const cEnd = el.dataStart + el.size;
      let clusterTime = 0;
      let q = el.dataStart;
      while (q < cEnd) {
        const c = readEl(b, q, cEnd);
        if (!c) break;
        // A Cluster of unknown size ends where the next Cluster starts.
        if (c.id === ID_CLUSTER) break;
        if (c.id === ID_TIMECODE) clusterTime = readUint(b, c.dataStart, Math.min(8, c.size));
        const blocks: El[] = [];
        if (c.id === ID_SIMPLE_BLOCK) blocks.push(c);
        if (c.id === ID_BLOCK_GROUP) {
          const inner = readEl(b, c.dataStart, c.dataStart + c.size);
          if (inner && inner.id === ID_BLOCK) blocks.push(inner);
        }
        for (const blk of blocks) {
          const track = readSize(b, blk.dataStart);
          if (!track) continue;
          const at = blk.dataStart + track.len;
          if (at + 2 > b.length) continue;
          const rel = ((b[at] << 24) >> 16) | b[at + 1]; // signed 16-bit
          const t = clusterTime + rel;
          if (t > last) {
            if (t - last < 1000) step = t - last;
            last = t;
          }
        }
        q = c.dataStart + c.size;
      }
      p = clusterEnd(el, b, cEnd);
    } else {
      p = el.dataStart + el.size;
    }
  }
  return { last, step };
}

function clusterEnd(el: El, b: Uint8Array, cEnd: number): number {
  if (!el.unknown) return cEnd;
  // Unknown-size cluster: scan forward to the next Cluster id.
  for (let i = el.dataStart; i + 4 <= b.length; i++) {
    if (b[i] === 0x1f && b[i + 1] === 0x43 && b[i + 2] === 0xb6 && b[i + 3] === 0x75) return i;
  }
  return b.length;
}

function sizeVint(n: number): Uint8Array {
  // 8-byte size is always valid for EBML.
  const out = new Uint8Array(8);
  out[0] = 0x01;
  let v = n;
  for (let i = 7; i >= 1; i--) {
    out[i] = v % 256;
    v = Math.floor(v / 256);
  }
  return out;
}

export function isWebm(bytes: Uint8Array): boolean {
  return bytes.length > 4 && readUint(bytes, 0, 4) === ID_EBML;
}

/** The WebM with a Duration in its header, or null when it already has one / cannot be read. */
export function addWebmDuration(bytes: Uint8Array, fallbackMs = 0): Uint8Array | null {
  if (!isWebm(bytes)) return null;
  const ebml = readEl(bytes, 0, bytes.length);
  if (!ebml) return null;
  const seg = readEl(bytes, ebml.dataStart + ebml.size, bytes.length);
  if (!seg || seg.id !== ID_SEGMENT) return null;
  const segEnd = seg.dataStart + seg.size;
  let info: El | null = null;
  let p = seg.dataStart;
  while (p < segEnd) {
    const el = readEl(bytes, p, segEnd);
    if (!el) return null;
    if (el.id === ID_INFO) {
      info = el;
      break;
    }
    if (el.id === ID_CLUSTER) break;
    p = el.dataStart + el.size;
  }
  if (!info || info.unknown) return null;
  let scale = 1_000_000;
  let q = info.dataStart;
  const infoEnd = info.dataStart + info.size;
  while (q < infoEnd) {
    const el = readEl(bytes, q, infoEnd);
    if (!el) return null;
    if (el.id === ID_DURATION) return null; // already there
    if (el.id === ID_TIMECODE_SCALE) scale = readUint(bytes, el.dataStart, Math.min(8, el.size)) || scale;
    q = el.dataStart + el.size;
  }
  const { last, step } = lastBlockTime(bytes, seg);
  let duration = last + (step || Math.round(33_333_333 / scale));
  if (last <= 0) duration = (fallbackMs * 1_000_000) / scale;
  if (!(duration > 0)) return null;

  const durEl = new Uint8Array(2 + 1 + 8);
  durEl[0] = 0x44;
  durEl[1] = 0x89;
  durEl[2] = 0x88; // size 8
  new DataView(durEl.buffer).setFloat64(3, duration);

  const newInfoSize = info.size + durEl.length;
  const infoId = bytes.subarray(info.start, info.start + 4); // Info id is 4 bytes
  const sizeField = sizeVint(newInfoSize);
  const before = bytes.subarray(0, info.start);
  const infoBody = bytes.subarray(info.dataStart, infoEnd);
  const after = bytes.subarray(infoEnd);
  const grow = 4 + sizeField.length + newInfoSize - (infoEnd - info.start);
  const out = new Uint8Array(bytes.length + grow);
  let w = 0;
  out.set(before, w);
  w += before.length;
  out.set(infoId, w);
  w += 4;
  out.set(sizeField, w);
  w += sizeField.length;
  out.set(infoBody, w);
  w += infoBody.length;
  out.set(durEl, w);
  w += durEl.length;
  out.set(after, w);
  // A Segment with a known size grows with the Info.
  if (!seg.unknown) {
    const id = readId(out, seg.start);
    const sz = id && readSize(out, seg.start + id.len);
    if (!id || !sz) return null;
    const newSize = seg.size + grow;
    if (newSize >= 2 ** (7 * sz.len) - 1) return null;
    let v = newSize;
    for (let i = sz.len - 1; i >= 0; i--) {
      out[seg.start + id.len + i] = v % 256;
      v = Math.floor(v / 256);
    }
    out[seg.start + id.len] |= 0x80 >> (sz.len - 1);
  }
  return out;
}
