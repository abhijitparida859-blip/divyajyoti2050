import { APP_PLAY_STORE_URL } from '../appLinks';
/**
 * 100% Offline, Zero-Dependency ISO/IEC 18004 Standard QR Code Matrix & SVG Generator
 * - Supports Versions 1 to 6 (Byte Mode, Error Correction Level L, up to 134 UTF-8 bytes)
 * - Authentic GF(256) Reed-Solomon ECC (primitive polynomial 0x11D), Alignment Patterns,
 *   Timing Strips, Dark Module, Zigzag Bit Placement, 8-Mask Penalty Selection & BCH(15,5) Format Info.
 * - ₹0 external API / network cost — scannable by any Android/iOS Camera, WhatsApp, Google Lens, or UPI app.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  totalDataCodewords: number;
  ecCodewordsPerBlock: number;
  numBlocks: number;
  alignmentCenters: number[];
}

const VERSION_SPECS_L: readonly QrVersionSpec[] = [
  { version: 1, size: 21, totalDataCodewords: 19, ecCodewordsPerBlock: 7, numBlocks: 1, alignmentCenters: [] },
  { version: 2, size: 25, totalDataCodewords: 34, ecCodewordsPerBlock: 10, numBlocks: 1, alignmentCenters: [6, 18] },
  { version: 3, size: 29, totalDataCodewords: 55, ecCodewordsPerBlock: 15, numBlocks: 1, alignmentCenters: [6, 22] },
  { version: 4, size: 33, totalDataCodewords: 80, ecCodewordsPerBlock: 20, numBlocks: 1, alignmentCenters: [6, 26] },
  { version: 5, size: 37, totalDataCodewords: 108, ecCodewordsPerBlock: 26, numBlocks: 1, alignmentCenters: [6, 30] },
  { version: 6, size: 41, totalDataCodewords: 136, ecCodewordsPerBlock: 18, numBlocks: 2, alignmentCenters: [6, 34] },
];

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

function buildCodewords(payloadBytes: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator: Byte mode = 0100 (4 bits)
  pushBits(0b0100, 4);
  // Character count indicator: 8 bits for Versions 1–9 in Byte mode
  pushBits(payloadBytes.length, 8);
  for (let i = 0; i < payloadBytes.length; i++) {
    pushBits(payloadBytes[i], 8);
  }

  const maxDataBits = spec.totalDataCodewords * 8;
  const terminatorLen = Math.min(4, maxDataBits - bits.length);
  pushBits(0, terminatorLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords = new Uint8Array(spec.totalDataCodewords);
  const byteCount = bits.length / 8;
  for (let i = 0; i < byteCount; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j];
    }
    dataWords[i] = b;
  }

  // Pad alternating 0xEC, 0x11
  const pads = [0xec, 0x11];
  for (let i = byteCount; i < spec.totalDataCodewords; i++) {
    dataWords[i] = pads[(i - byteCount) % 2];
  }

  if (spec.numBlocks === 1) {
    const ec = computeReedSolomonEc(dataWords, spec.ecCodewordsPerBlock);
    const all = new Uint8Array(dataWords.length + ec.length);
    all.set(dataWords, 0);
    all.set(ec, dataWords.length);
    return all;
  }

  // Multi-block interleaving (Version 6 Level L: 2 blocks × 68 data + 18 EC)
  const blockDataLen = spec.totalDataCodewords / spec.numBlocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.numBlocks; b++) {
    const slice = dataWords.slice(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(computeReedSolomonEc(slice, spec.ecCodewordsPerBlock));
  }

  const interleaved: number[] = [];
  for (let i = 0; i < blockDataLen; i++) {
    for (let b = 0; b < spec.numBlocks; b++) interleaved.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecCodewordsPerBlock; i++) {
    for (let b = 0; b < spec.numBlocks; b++) interleaved.push(ecBlocks[b][i]);
  }
  return new Uint8Array(interleaved);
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

  // Top-left format strip
  for (let i = 0; i <= 5; i++) setF(8, i, i);
  setF(8, 7, 6);
  setF(8, 8, 7);
  setF(7, 8, 8);
  for (let i = 9; i < 15; i++) setF(14 - i, 8, i);

  // Top-right & bottom-left format strips
  for (let i = 0; i < 8; i++) setF(8, size - 1 - i, i);
  for (let i = 8; i < 15; i++) setF(size - 15 + i, 8, i);

  // Dark module
  modules[size - 8][8] = true;
  isFunc[size - 8][8] = true;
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

export function generateQrMatrix(rawText: string): boolean[][] {
  const clean = (rawText || '').trim() || APP_PLAY_STORE_URL;
  let payload = encodeUtf8Bytes(clean);
  if (payload.length > 134) {
    payload = payload.slice(0, 134);
  }

  // Pick smallest Version 1..6 that fits payload + 2 header bytes
  const spec =
    VERSION_SPECS_L.find((s) => payload.length + 2 <= s.totalDataCodewords) ||
    VERSION_SPECS_L[VERSION_SPECS_L.length - 1];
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

  // 3. Alignment Patterns (Versions 2..6)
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

  // 4. Zigzag Data + EC Bit Placement
  const codewords = buildCodewords(payload, spec);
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
