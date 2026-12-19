/**
 * A QR reader for the tests only, written from ISO/IEC 18004 and sharing no code with the app's
 * generator, so a mistake there cannot hide here. It reads both copies of the format bits, checks
 * every Reed-Solomon block (all syndromes zero) and returns the text.
 */

// Level L: [EC codewords a block, [blocks, data codewords a block], …] for versions 1–20.
const LEVEL_L: Record<number, [number, ...[number, number][]]> = {
  1: [7, [1, 19]], 2: [10, [1, 34]], 3: [15, [1, 55]], 4: [20, [1, 80]], 5: [26, [1, 108]],
  6: [18, [2, 68]], 7: [20, [2, 78]], 8: [24, [2, 97]], 9: [30, [2, 116]], 10: [18, [2, 68], [2, 69]],
  11: [20, [4, 81]], 12: [24, [2, 92], [2, 93]], 13: [26, [4, 107]], 14: [30, [3, 115], [1, 116]],
  15: [22, [5, 87], [1, 88]], 16: [24, [5, 98], [1, 99]], 17: [28, [1, 107], [5, 108]],
  18: [30, [5, 120], [1, 121]], 19: [28, [3, 113], [4, 114]], 20: [28, [3, 107], [5, 108]],
};
const CENTRES: Record<number, number[]> = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42],
  9: [6, 26, 46], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66],
  15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86],
  20: [6, 34, 62, 90],
};
// Published format strings of level L for masks 0–7, most significant bit first.
const FORMAT_L = [
  '111011111000100', '111001011110011', '111110110101010', '111100010011101',
  '110011000101111', '110001100011000', '110110001000001', '110100101110110',
];
const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

const mul = (a: number, b: number): number => {
  let out = 0;
  for (let x = a, y = b; y; y >>= 1) {
    if (y & 1) out ^= x;
    x = x & 0x80 ? ((x << 1) ^ 0x11d) & 0xff : x << 1;
  }
  return out;
};

const flips: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

export function readQr(m: boolean[][]): { text: string; version: number; mask: number } {
  const n = m.length;
  const version = (n - 17) / 4;
  if (!LEVEL_L[version]) throw new Error(`size ${n} is no known version`);
  const bit = (r: number, c: number) => (m[r][c] ? '1' : '0');

  // Format bits, MSB first. Copy 1: row 8 from the left edge, then up column 8. Copy 2: up column 8
  // from the bottom edge, then row 8 to the right edge.
  let one = '';
  for (const c of [0, 1, 2, 3, 4, 5, 7, 8]) one += bit(8, c);
  for (const r of [7, 5, 4, 3, 2, 1, 0]) one += bit(r, 8);
  let two = '';
  for (let i = 1; i <= 7; i++) two += bit(n - i, 8);
  for (let c = n - 8; c < n; c++) two += bit(8, c);
  const mask = FORMAT_L.indexOf(one);
  if (mask < 0) throw new Error(`first format copy ${one} is not valid`);
  if (two !== one) throw new Error('the two format copies differ');
  if (!m[n - 8][8]) throw new Error('dark module missing');

  // Which modules are not data.
  const fixed = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const fill = (r0: number, c0: number, h: number, w: number) => {
    for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) fixed[r][c] = true;
  };
  fill(0, 0, 9, 9);
  fill(0, n - 8, 9, 8);
  fill(n - 8, 0, 8, 9);
  fill(6, 0, 1, n);
  fill(0, 6, n, 1);
  const ce = CENTRES[version];
  const last = ce[ce.length - 1];
  for (const r of ce) for (const c of ce) {
    if ((r === 6 && c === 6) || (r === 6 && c === last) || (r === last && c === 6)) continue;
    fill(r - 2, c - 2, 5, 5);
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      if (m[r + dr][c + dc] !== (Math.max(Math.abs(dr), Math.abs(dc)) !== 1)) throw new Error('bad alignment mark');
    }
  }
  if (version >= 7) {
    fill(0, n - 11, 6, 3);
    fill(n - 11, 0, 3, 6);
    let a = '';
    let b = '';
    for (let i = 17; i >= 0; i--) {
      a += bit(Math.floor(i / 3), n - 11 + (i % 3));
      b += bit(n - 11 + (i % 3), Math.floor(i / 3));
    }
    if (a !== b) throw new Error('the two version copies differ');
    if (parseInt(a.slice(0, 6), 2) !== version) throw new Error(`version bits say ${parseInt(a.slice(0, 6), 2)}`);
    let rem = parseInt(a, 2);
    for (let i = 17; i >= 12; i--) if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
    if (rem !== 0) throw new Error('version check bits wrong');
  }

  const bits: number[] = [];
  let up = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let k = 0; k < n; k++) {
      const r = up ? n - 1 - k : k;
      for (const c of [right, right - 1]) if (!fixed[r][c]) bits.push(Number(m[r][c] !== flips[mask](r, c)));
    }
    up = !up;
  }
  const words: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  // Take the blocks apart again.
  const [ec, ...groups] = LEVEL_L[version];
  const sizes = groups.flatMap(([count, data]) => Array<number>(count).fill(data));
  const blocks: number[][] = sizes.map(() => []);
  let at = 0;
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((s, b) => { if (i < s) blocks[b].push(words[at++]); });
  for (let i = 0; i < ec; i++) blocks.forEach((b) => b.push(words[at++]));
  if (at !== words.length) throw new Error(`${words.length} codewords, expected ${at}`);
  let root = 1;
  for (let i = 0; i < ec; i++) {
    for (const b of blocks) if (b.reduce((v, w) => mul(v, root) ^ w, 0) !== 0) throw new Error('error correction does not fit');
    root = mul(root, 2);
  }

  const data = blocks.flatMap((b, i) => b.slice(0, sizes[i])).map((w) => w.toString(2).padStart(8, '0')).join('');
  let pos = 0;
  const take = (len: number) => {
    const v = parseInt(data.slice(pos, pos + len) || '0', 2);
    pos += len;
    return v;
  };
  const bytes: number[] = [];
  while (data.length - pos >= 4) {
    const mode = take(4);
    if (mode === 0) break;
    if (mode === 4) {
      const len = take(version < 10 ? 8 : 16);
      for (let i = 0; i < len; i++) bytes.push(take(8));
    } else if (mode === 2) {
      const len = take(version < 10 ? 9 : 11);
      let i = 0;
      for (; i + 1 < len; i += 2) {
        const v = take(11);
        bytes.push(ALNUM.charCodeAt(Math.floor(v / 45)), ALNUM.charCodeAt(v % 45));
      }
      if (i < len) bytes.push(ALNUM.charCodeAt(take(6)));
    } else throw new Error(`unknown mode ${mode}`);
  }
  return { text: new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)), version, mask };
}
