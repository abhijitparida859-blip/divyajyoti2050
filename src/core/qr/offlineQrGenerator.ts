import { APP_PLAY_STORE_URL } from '../appLinks';
/**
 * QR codes made on the phone, after ISO/IEC 18004: versions 1 to 20, error correction level L.
 * A long run of capital letters, digits and % (an address in Odia or Hindi inside a link) is stored
 * in the alphanumeric mode, which needs a third less room than bytes.
 * A text that does not fit gives no code at all, never a shortened one that opens something else.
 * src/tests/qrReadsBack.test.ts reads the codes back with a reader of its own.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  ecCodewordsPerBlock: number;
  /** [how many blocks, data codewords in each], shorter blocks first. */
  blocks: readonly (readonly [number, number])[];
  alignmentCenters: number[];
}

const VERSION_SPECS_L: readonly QrVersionSpec[] = [
  { version: 1, size: 21, ecCodewordsPerBlock: 7, blocks: [[1, 19]], alignmentCenters: [] },
  { version: 2, size: 25, ecCodewordsPerBlock: 10, blocks: [[1, 34]], alignmentCenters: [6, 18] },
  { version: 3, size: 29, ecCodewordsPerBlock: 15, blocks: [[1, 55]], alignmentCenters: [6, 22] },
  { version: 4, size: 33, ecCodewordsPerBlock: 20, blocks: [[1, 80]], alignmentCenters: [6, 26] },
  { version: 5, size: 37, ecCodewordsPerBlock: 26, blocks: [[1, 108]], alignmentCenters: [6, 30] },
  { version: 6, size: 41, ecCodewordsPerBlock: 18, blocks: [[2, 68]], alignmentCenters: [6, 34] },
  { version: 7, size: 45, ecCodewordsPerBlock: 20, blocks: [[2, 78]], alignmentCenters: [6, 22, 38] },
  { version: 8, size: 49, ecCodewordsPerBlock: 24, blocks: [[2, 97]], alignmentCenters: [6, 24, 42] },
  { version: 9, size: 53, ecCodewordsPerBlock: 30, blocks: [[2, 116]], alignmentCenters: [6, 26, 46] },
  { version: 10, size: 57, ecCodewordsPerBlock: 18, blocks: [[2, 68], [2, 69]], alignmentCenters: [6, 28, 50] },
  { version: 11, size: 61, ecCodewordsPerBlock: 20, blocks: [[4, 81]], alignmentCenters: [6, 30, 54] },
  { version: 12, size: 65, ecCodewordsPerBlock: 24, blocks: [[2, 92], [2, 93]], alignmentCenters: [6, 32, 58] },
  { version: 13, size: 69, ecCodewordsPerBlock: 26, blocks: [[4, 107]], alignmentCenters: [6, 34, 62] },
  { version: 14, size: 73, ecCodewordsPerBlock: 30, blocks: [[3, 115], [1, 116]], alignmentCenters: [6, 26, 46, 66] },
  { version: 15, size: 77, ecCodewordsPerBlock: 22, blocks: [[5, 87], [1, 88]], alignmentCenters: [6, 26, 48, 70] },
  { version: 16, size: 81, ecCodewordsPerBlock: 24, blocks: [[5, 98], [1, 99]], alignmentCenters: [6, 26, 50, 74] },
  { version: 17, size: 85, ecCodewordsPerBlock: 28, blocks: [[1, 107], [5, 108]], alignmentCenters: [6, 30, 54, 78] },
  { version: 18, size: 89, ecCodewordsPerBlock: 30, blocks: [[5, 120], [1, 121]], alignmentCenters: [6, 30, 56, 82] },
  { version: 19, size: 93, ecCodewordsPerBlock: 28, blocks: [[3, 113], [4, 114]], alignmentCenters: [6, 30, 58, 86] },
  { version: 20, size: 97, ecCodewordsPerBlock: 28, blocks: [[3, 107], [5, 108]], alignmentCenters: [6, 34, 62, 90] },
];

const dataCodewords = (s: QrVersionSpec) => s.blocks.reduce((sum, [count, data]) => sum + count * data, 0);

// GF(256) log/antilog tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

export function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

export function computeReedSolomonEc(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = buildRsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecLen - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecLen - 1] = gfMul(gen[ecLen], factor);
  }
  return rem;
}

function encodeUtf8Bytes(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return new Uint8Array(out);
}

const ALPHANUMERIC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const ALPHANUMERIC_RUN = /[0-9A-Z $%*+\-./:]{16,}/g;

/** The text as QR segments. The length fields are wider from version 10 on. */
function buildDataBits(text: string, version: number): number[] {
  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  const pushBytes = (part: string) => {
    if (!part) return;
    const bytes = encodeUtf8Bytes(part);
    push(0b0100, 4);
    push(bytes.length, version < 10 ? 8 : 16);
    bytes.forEach((b) => push(b, 8));
  };
  const pushAlphanumeric = (part: string) => {
    push(0b0010, 4);
    push(part.length, version < 10 ? 9 : 11);
    for (let i = 0; i < part.length; i += 2) {
      const a = ALPHANUMERIC.indexOf(part[i]);
      if (i + 1 < part.length) push(a * 45 + ALPHANUMERIC.indexOf(part[i + 1]), 11);
      else push(a, 6);
    }
  };
  let done = 0;
  for (const run of text.matchAll(ALPHANUMERIC_RUN)) {
    pushBytes(text.slice(done, run.index));
    pushAlphanumeric(run[0]);
    done = (run.index ?? 0) + run[0].length;
  }
  pushBytes(text.slice(done));
  return bits;
}

/** The smallest version the text fits in, or null when it is too long. */
function fitVersion(text: string): { spec: QrVersionSpec; bits: number[] } | null {
  for (const spec of VERSION_SPECS_L) {
    const bits = buildDataBits(text, spec.version);
    if (bits.length <= dataCodewords(spec) * 8) return { spec, bits };
  }
  return null;
}

export const fitsInQr = (text: string): boolean => fitVersion(text.trim()) !== null;

function buildCodewords(dataBits: number[], spec: QrVersionSpec): Uint8Array {
  const total = dataCodewords(spec);
  const bits = dataBits.slice();
  for (let i = Math.min(4, total * 8 - bits.length); i > 0; i--) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const words = new Uint8Array(total);
  const byteCount = bits.length / 8;
  for (let i = 0; i < byteCount; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    words[i] = b;
  }
  // Pad alternating 0xEC, 0x11
  for (let i = byteCount; i < total; i++) words[i] = (i - byteCount) % 2 === 0 ? 0xec : 0x11;

  const dataBlocks: Uint8Array[] = [];
  let at = 0;
  for (const [count, len] of spec.blocks) {
    for (let b = 0; b < count; b++) {
      dataBlocks.push(words.slice(at, at + len));
      at += len;
    }
  }
  const ecBlocks = dataBlocks.map((d) => computeReedSolomonEc(d, spec.ecCodewordsPerBlock));
  const out: number[] = [];
  const longest = Math.max(...dataBlocks.map((d) => d.length));
  for (let i = 0; i < longest; i++) for (const d of dataBlocks) if (i < d.length) out.push(d[i]);
  for (let i = 0; i < spec.ecCodewordsPerBlock; i++) for (const e of ecBlocks) out.push(e[i]);
  return new Uint8Array(out);
}

function computeFormatBits(ecLevelBits: number, mask: number): number {
  const data = ((ecLevelBits & 0b11) << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function maskPredicate(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function drawFormatBits(modules: boolean[][], isFunc: boolean[][], size: number, mask: number): void {
  // Error Correction Level L = 01 in ISO/IEC 18004 Format Information
  const bits = computeFormatBits(0b01, mask);

  const setF = (r: number, c: number, bitIdx: number) => {
    const val = ((bits >>> bitIdx) & 1) === 1;
    modules[r][c] = val;
    isFunc[r][c] = true;
  };

  // Top-left copy: bit 0 at the top of column 8, down to the corner, then left along row 8
  for (let i = 0; i <= 5; i++) setF(i, 8, i);
  setF(7, 8, 6);
  setF(8, 8, 7);
  setF(8, 7, 8);
  for (let i = 9; i < 15; i++) setF(8, 14 - i, i);

  // Top-right & bottom-left format strips
  for (let i = 0; i < 8; i++) setF(8, size - 1 - i, i);
  for (let i = 8; i < 15; i++) setF(size - 15 + i, 8, i);

  // Dark module
  modules[size - 8][8] = true;
  isFunc[size - 8][8] = true;
}

/** From version 7 on the code also carries its version number, twice. */
function drawVersionBits(modules: boolean[][], isFunc: boolean[][], size: number, version: number): void {
  if (version < 7) return;
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
  const bits = (version << 12) | rem;
  for (let i = 0; i < 18; i++) {
    const dark = ((bits >>> i) & 1) === 1;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    modules[a][b] = dark;
    isFunc[a][b] = true;
    modules[b][a] = dark;
    isFunc[b][a] = true;
  }
}

function computePenalty(modules: boolean[][], size: number): number {
  let score = 0;
  // Rule 1: 5+ consecutive same-color modules in rows/cols
  for (let r = 0; r < size; r++) {
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        runLen++;
        if (runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        runLen++;
        if (runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runLen = 1;
      }
    }
  }
  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }
  return score;
}

/** Dark modules row by row; an empty list when the text is too long for a code that phones can read. */
export function generateQrMatrix(rawText: string): boolean[][] {
  const clean = (rawText || '').trim() || APP_PLAY_STORE_URL;
  const fit = fitVersion(clean);
  if (!fit) return [];
  const { spec, bits } = fit;
  const size = spec.size;

  const baseMod: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunctionModule = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    baseMod[r][c] = dark;
    isFunc[r][c] = true;
  };

  // 1. Three 7x7 Finder Patterns + 1-module white separators
  const drawFinder = (topR: number, leftC: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunctionModule(r, c, inOuter && (onBorder || inCore));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // 2. Timing Patterns (row 6 and col 6)
  for (let i = 8; i < size - 8; i++) {
    setFunctionModule(6, i, i % 2 === 0);
    setFunctionModule(i, 6, i % 2 === 0);
  }

  // 3. Alignment Patterns (from version 2 on)
  const centers = spec.alignmentCenters;
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      // Skip corners overlapping the 3 finder patterns
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === centers.length - 1) ||
        (i === centers.length - 1 && j === 0)
      ) {
        continue;
      }
      const cr = centers[i];
      const cc = centers[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunctionModule(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Reserve Format Info slots first so zigzag skips them
  drawFormatBits(baseMod, isFunc, size, 0);
  drawVersionBits(baseMod, isFunc, size, spec.version);

  // 4. Zigzag Data + EC Bit Placement
  const codewords = buildCodewords(bits, spec);
  let bitIdx = 0;
  const totalBits = codewords.length * 8;

  let upward = true;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5; // Skip vertical timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = rightCol - dc;
        if (!isFunc[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            const byteVal = codewords[bitIdx >>> 3];
            dark = ((byteVal >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          baseMod[r][c] = dark;
        }
      }
    }
    upward = !upward;
  }

  // 5. Choose lowest-penalty mask among 0..7
  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid: boolean[][] = baseMod;

  for (let m = 0; m < 8; m++) {
    const candidate = baseMod.map((row, r) =>
      row.map((val, c) => (!isFunc[r][c] && maskPredicate(m, r, c) ? !val : val))
    );
    drawFormatBits(candidate, isFunc, size, m);
    const sc = computePenalty(candidate, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = m;
      bestGrid = candidate;
    }
  }

  void bestMask;
  return bestGrid;
}

/**
 * Generates an SVG path string (`Mx y h1 v1 h-1 z ...`) with a 2-module white quiet zone
 * for crisp vector rendering at any print DPI (300–1200 DPI).
 */
export function generateQrSvgData(rawText: string, quietZone = 2): { viewBoxSize: number; pathD: string; moduleCount: number } {
  const matrix = generateQrMatrix(rawText);
  const n = matrix.length;
  const viewBoxSize = n + quietZone * 2;
  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        parts.push(`M${c + quietZone} ${r + quietZone}h1v1h-1z`);
      }
    }
  }
  return { viewBoxSize, pathD: parts.join(''), moduleCount: n };
}

/**
 * Resolves a Pandit/Shopkeeper's custom link, UPI ID, or mobile phone number into a real scannable URL:
 * - Full URL / `upi://` / `tel:` -> returned directly
 * - UPI VPA (`name@bank`) -> `upi://pay?pa=...`
 * - 10-digit Indian phone number -> `https://wa.me/91<10digits>`
 */
export function resolveSmartQrTarget(customLink?: string, fallbackPhoneText?: string): string {
  const raw = (customLink || '').trim();
  if (raw) {
    if (/^(https?:\/\/|upi:\/\/|tel:|mailto:)/i.test(raw)) return raw;
    if (/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(raw)) {
      return `upi://pay?pa=${encodeURIComponent(raw)}`;
    }
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(raw)) {
      return `https://${raw}`;
    }
    const digitsInLink = raw.replace(/\D/g, '');
    if (digitsInLink.length >= 10) {
      return `https://wa.me/91${digitsInLink.slice(-10)}`;
    }
  }
  const phoneDigits = (fallbackPhoneText || '').replace(/\D/g, '');
  if (phoneDigits.length >= 10) {
    return `https://wa.me/91${phoneDigits.slice(-10)}`;
  }
  return '';
}
