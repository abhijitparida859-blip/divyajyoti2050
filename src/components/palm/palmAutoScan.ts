// Auto palm analysis on the phone: photo pixels -> rough line / mount / hand-shape observations.
// Crude by design (fixed parts of the hand box, light and shade); the page labels every result
// "guessed from the photo" and lets the user correct it.
import { Img, toGray, skinMask, boxMean, darkMap, palmBBox, Box } from './palmPixel';
import { RekhaKey, RekhaObs, ParvatKey, ParvatObs, HastaType, AnguliTip } from './palmShastra1';

export interface LineDet {
  conf: number;
  frac: number;
  dark: number;
  gaps: number;
  runs: number;
  thick: number;
  cross: boolean;
}

export interface TracePoint {
  x: number; // normalized 0..1 of image width
  y: number; // normalized 0..1 of image height
}

export interface MountTelemetry {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  radius: number; // normalized 0..1 of width
  fill: number; // 0..1 skin fill ratio
  contrast: number; // local ridge darkness
}

export interface AutoPalm {
  lines: Record<RekhaKey, LineDet>;
  mounts: Record<ParvatKey, ParvatObs>;
  hasta: HastaType;
  skinPct: number;
  aspect: number;
  quality: 'good' | 'fair' | 'poor';
  warnings: string[]; // codes: low_skin | no_palm | cropped | flat_light
  // Rough measurements from the image pixels:
  thumbLeft?: boolean;
  thumbFlex?: 'flexible' | 'medium' | 'stiff';
  fingerTip?: AnguliTip;
  fingerKnots?: 'smooth' | 'knotted' | 'mixed';
  manibandhaCount?: number;
  palmBox?: { x0: number; y0: number; x1: number; y1: number };
  mountCenters?: Record<ParvatKey, MountTelemetry>;
  lineTraces?: Record<RekhaKey, TracePoint[]>;
  metrics?: {
    meanContrast: number;
    ridgeEnergy: number;
    thumbSpreadRatio: number;
    tipTaperRatio: number;
    knotVariance: number;
  };
}

const R = (n: number) => Math.max(0, Math.min(1, n));

interface ScanWithTrace {
  det: LineDet;
  trace: TracePoint[];
}

function scanHWithTrace(
  d: Float32Array,
  w: number,
  h: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  t: number
): ScanWithTrace {
  const cols = x1 - x0;
  const det: LineDet = { conf: 0, frac: 0, dark: 0, gaps: 0, runs: 0, thick: 0, cross: false };
  const trace: TracePoint[] = [];
  if (cols < 8 || y1 <= y0) return { det, trace };

  let bestY = y0;
  let bestS = -1;
  for (let y = y0; y < y1; y++) {
    let hits = 0;
    let sum = 0;
    for (let x = x0; x < x1; x++) {
      const v = d[y * w + x];
      if (v > t) {
        hits++;
        sum += v;
      }
    }
    const s = hits > 0 ? (hits / cols) * 0.5 + 0.5 * Math.min(1, sum / hits / 45) : -1;
    if (s > bestS) {
      bestS = s;
      bestY = y;
    }
  }

  const yA = Math.max(y0, bestY - 3);
  const yB = Math.min(y1 - 1, bestY + 3);
  const prof = new Float32Array(cols);
  const peakY = new Int32Array(cols);
  for (let x = x0; x < x1; x++) {
    let m = 0;
    let py = bestY;
    for (let y = yA; y <= yB; y++) {
      const val = d[y * w + x];
      if (val > m) {
        m = val;
        py = y;
      }
    }
    prof[x - x0] = m;
    peakY[x - x0] = py;
  }

  let first = -1;
  let last = -1;
  let hits = 0;
  let sum = 0;
  for (let i = 0; i < cols; i++) {
    if (prof[i] > t) {
      if (first < 0) first = i;
      last = i;
      hits++;
      sum += prof[i];
    }
  }
  if (first < 0) return { det, trace };

  det.frac = (last - first + 1) / cols;
  det.dark = sum / hits;
  let gaps = 0;
  let runs = 0;
  let inRun = false;
  for (let i = first; i <= last; i++) {
    if (prof[i] > t) {
      if (!inRun) {
        runs++;
        inRun = true;
      }
    } else {
      if (inRun) inRun = false;
      if (i > first && i < last) {
        let g = 0;
        let j = i;
        while (j <= last && prof[j] <= t) {
          g++;
          j++;
        }
        if (g >= 6) gaps++;
        i = j - 1;
      }
    }
  }
  det.gaps = gaps;
  det.runs = runs;

  let thick = 0;
  let n = 0;
  for (let i = first; i <= last; i += Math.max(1, Math.floor(cols / 12))) {
    const x = x0 + i;
    let t2 = 0;
    for (let y = yA; y <= yB; y++) if (d[y * w + x] > t) t2++;
    if (t2 > 0) {
      thick += t2;
      n++;
    }
  }
  det.thick = n ? thick / n : 0;
  const hitRate = hits / cols;
  det.conf = R(hitRate * 0.55 + Math.min(1, det.dark / 45) * 0.45 * (det.frac > 0.15 ? 1 : 0.4));

  // Sample 8 points along the detected span for visual overlay
  const span = Math.max(1, last - first);
  const steps = Math.min(8, span + 1);
  for (let s = 0; s < steps; s++) {
    const idx = Math.min(last, first + Math.round((s / Math.max(1, steps - 1)) * span));
    trace.push({
      x: R((x0 + idx) / Math.max(1, w)),
      y: R(peakY[idx] / Math.max(1, h)),
    });
  }

  return { det, trace };
}

function scanVWithTrace(
  d: Float32Array,
  w: number,
  h: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  t: number
): ScanWithTrace {
  const rows = y1 - y0;
  const det: LineDet = { conf: 0, frac: 0, dark: 0, gaps: 0, runs: 0, thick: 0, cross: false };
  const trace: TracePoint[] = [];
  if (rows < 8 || x1 <= x0) return { det, trace };

  let bestX = x0;
  let bestS = -1;
  for (let x = x0; x < x1; x++) {
    let hits = 0;
    let sum = 0;
    for (let y = y0; y < y1; y++) {
      const v = d[y * w + x];
      if (v > t) {
        hits++;
        sum += v;
      }
    }
    const s = hits > 0 ? (hits / rows) * 0.5 + 0.5 * Math.min(1, sum / hits / 45) : -1;
    if (s > bestS) {
      bestS = s;
      bestX = x;
    }
  }

  const xA = Math.max(x0, bestX - 3);
  const xB = Math.min(x1 - 1, bestX + 3);
  const prof = new Float32Array(rows);
  const peakX = new Int32Array(rows);
  for (let y = y0; y < y1; y++) {
    let m = 0;
    let px = bestX;
    for (let x = xA; x <= xB; x++) {
      const val = d[y * w + x];
      if (val > m) {
        m = val;
        px = x;
      }
    }
    prof[y - y0] = m;
    peakX[y - y0] = px;
  }

  let first = -1;
  let last = -1;
  let hits = 0;
  let sum = 0;
  for (let i = 0; i < rows; i++) {
    if (prof[i] > t) {
      if (first < 0) first = i;
      last = i;
      hits++;
      sum += prof[i];
    }
  }
  if (first < 0) return { det, trace };

  det.frac = (last - first + 1) / rows;
  det.dark = sum / hits;
  let gaps = 0;
  let runs = 0;
  let inRun = false;
  for (let i = first; i <= last; i++) {
    if (prof[i] > t) {
      if (!inRun) {
        runs++;
        inRun = true;
      }
    } else {
      if (inRun) inRun = false;
      if (i > first && i < last) {
        let g = 0;
        let j = i;
        while (j <= last && prof[j] <= t) {
          g++;
          j++;
        }
        if (g >= 6) gaps++;
        i = j - 1;
      }
    }
  }
  det.gaps = gaps;
  det.runs = runs;
  det.conf = R((hits / rows) * 0.55 + Math.min(1, det.dark / 45) * 0.45 * (det.frac > 0.15 ? 1 : 0.4));

  const span = Math.max(1, last - first);
  const steps = Math.min(8, span + 1);
  for (let s = 0; s < steps; s++) {
    const idx = Math.min(last, first + Math.round((s / Math.max(1, steps - 1)) * span));
    trace.push({
      x: R(peakX[idx] / Math.max(1, w)),
      y: R((y0 + idx) / Math.max(1, h)),
    });
  }

  return { det, trace };
}

function mountLevel(
  d: Float32Array,
  mask: Uint8Array,
  w: number,
  h: number,
  cx: number,
  cy: number,
  rad: number,
  med: number
): { obs: ParvatObs; telemetry: MountTelemetry } {
  let skin = 0;
  let sum = 0;
  let n = 0;
  let maxRidge = 0;
  for (let y = cy - rad; y <= cy + rad; y++) {
    for (let x = cx - rad; x <= cx + rad; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > rad * rad) continue;
      const i = y * w + x;
      if (i < 0 || i >= d.length) continue;
      n++;
      if (mask[i]) skin++;
      sum += d[i];
      if (d[i] > maxRidge) maxRidge = d[i];
    }
  }
  const fill = n ? skin / n : 0;
  const dk = n ? sum / n : 0;
  let level: ParvatObs['level'] = 'normal';
  if (fill < 0.6) level = 'flat';
  else if (dk > med * 1.35 + 4) level = 'depressed';
  else if (dk < med * 0.75 && fill > 0.85) level = 'raised';

  const marks: string[] = [];
  if (maxRidge > med * 3.2 && fill > 0.75) {
    marks.push('star');
  }

  return {
    obs: { level, marks },
    telemetry: {
      x: R(cx / Math.max(1, w)),
      y: R(cy / Math.max(1, h)),
      radius: R(rad / Math.max(1, w)),
      fill: R(fill),
      contrast: Math.round(dk * 10) / 10,
    },
  };
}

export function toRekhaObs(det: LineDet): RekhaObs {
  const visible: RekhaObs['visible'] =
    det.conf < 0.22
      ? 'absent'
      : det.gaps >= 2 && det.conf >= 0.35
      ? 'broken'
      : det.conf >= 0.55
      ? 'clear'
      : 'faint';
  const length: RekhaObs['length'] = det.frac > 0.6 ? 'long' : det.frac > 0.3 ? 'medium' : 'short';
  const depth: RekhaObs['depth'] = det.dark >= 30 ? 'deep' : det.dark >= 16 ? 'medium' : 'shallow';
  const marks: string[] = [];
  if (det.thick > 5.5 && det.frac > 0.2) marks.push('island');
  if (det.runs >= 3 && det.frac > 0.5) marks.push('fork');
  if (det.gaps === 1) marks.push('chain');
  if (det.cross) marks.push('cross');
  return { visible, length, depth, marks, conf: Math.min(1, det.frac + 0.2) };
}

// Measure real finger geometry (tip taper, joint knot prominence, thumb spread) from pixel mask & darkMap
function analyzeFingerAndThumbGeometry(
  mask: Uint8Array,
  dark: Float32Array,
  w: number,
  h: number,
  box: Box,
  palmTop: number,
  palmBot: number,
  medDark: number
): {
  thumbFlex: 'flexible' | 'medium' | 'stiff';
  fingerTip: AnguliTip;
  fingerKnots: 'smooth' | 'knotted' | 'mixed';
  manibandhaCount: number;
  thumbSpreadRatio: number;
  tipTaperRatio: number;
  knotVariance: number;
} {
  const bw = Math.max(1, box.x1 - box.x0);
  const bh = Math.max(1, box.y1 - box.y0);
  const fingerZoneH = Math.max(4, palmTop - box.y0);

  // 1. Fingertip taper ratio: compare skin width in top 18% of finger zone vs lower 75% of finger zone
  const yTip0 = box.y0;
  const yTip1 = Math.min(h - 1, box.y0 + Math.max(2, Math.round(fingerZoneH * 0.22)));
  const yBase0 = Math.min(h - 1, box.y0 + Math.round(fingerZoneH * 0.62));
  const yBase1 = Math.min(h - 1, palmTop);

  let tipSkin = 0;
  let tipRows = Math.max(1, yTip1 - yTip0 + 1);
  for (let y = yTip0; y <= yTip1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      if (mask[y * w + x]) tipSkin++;
    }
  }
  let baseSkin = 0;
  let baseRows = Math.max(1, yBase1 - yBase0 + 1);
  for (let y = yBase0; y <= yBase1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      if (mask[y * w + x]) baseSkin++;
    }
  }
  const avgTipWidth = tipSkin / tipRows;
  const avgBaseWidth = Math.max(1, baseSkin / baseRows);
  const tipTaperRatio = R(avgTipWidth / avgBaseWidth);

  let fingerTip: AnguliTip = 'mixed';
  if (tipTaperRatio < 0.42) fingerTip = 'pointed';
  else if (tipTaperRatio < 0.62) fingerTip = 'conic';
  else if (tipTaperRatio > 0.88) fingerTip = 'spatulate';
  else if (tipTaperRatio >= 0.74) fingerTip = 'square';
  else fingerTip = 'mixed';

  // 2. Finger knot prominence: measure horizontal joint ridge contrast in finger zone
  let knotSum = 0;
  let knotN = 0;
  for (let y = box.y0 + Math.round(fingerZoneH * 0.25); y < palmTop; y += 2) {
    for (let x = box.x0; x < box.x1; x += 2) {
      const idx = y * w + x;
      if (mask[idx]) {
        knotSum += dark[idx];
        knotN++;
      }
    }
  }
  const knotMean = knotN ? knotSum / knotN : medDark;
  const knotVariance = Math.round((knotMean / Math.max(1, medDark)) * 100) / 100;
  let fingerKnots: 'smooth' | 'knotted' | 'mixed' = 'mixed';
  if (knotVariance >= 1.22) fingerKnots = 'knotted';
  else if (knotVariance <= 0.86) fingerKnots = 'smooth';

  // 3. Thumb flexibility / abduction spread: compare mid-lower palm width vs upper palm width
  const yUpperPalm = Math.min(h - 1, palmTop + Math.round((palmBot - palmTop) * 0.18));
  const yMidPalm = Math.min(h - 1, palmTop + Math.round((palmBot - palmTop) * 0.56));
  let upperSpan = 0;
  let midSpan = 0;
  for (let x = box.x0; x <= box.x1; x++) {
    if (mask[yUpperPalm * w + x]) upperSpan++;
    if (mask[yMidPalm * w + x]) midSpan++;
  }
  const thumbSpreadRatio = Math.round((midSpan / Math.max(1, upperSpan)) * 100) / 100;
  let thumbFlex: 'flexible' | 'medium' | 'stiff' = 'medium';
  if (thumbSpreadRatio >= 1.12) thumbFlex = 'flexible';
  else if (thumbSpreadRatio <= 0.92) thumbFlex = 'stiff';

  // 4. Manibandha (Bracelet) lines near wrist (bottom 12% of palm)
  const wristY0 = Math.max(palmTop, Math.round(palmBot - bh * 0.12));
  const wristX0 = Math.round(box.x0 + bw * 0.22);
  const wristX1 = Math.round(box.x0 + bw * 0.78);
  let braceletPeaks = 0;
  let inPeak = false;
  for (let y = wristY0; y < palmBot; y++) {
    let rowSum = 0;
    let rowN = 0;
    for (let x = wristX0; x < wristX1; x++) {
      rowSum += dark[y * w + x];
      rowN++;
    }
    const rowAvg = rowN ? rowSum / rowN : 0;
    if (rowAvg > medDark * 1.25 + 2) {
      if (!inPeak) {
        braceletPeaks++;
        inPeak = true;
      }
    } else {
      inPeak = false;
    }
  }
  const manibandhaCount = Math.max(0, Math.min(4, braceletPeaks));

  return {
    thumbFlex,
    fingerTip,
    fingerKnots,
    manibandhaCount,
    thumbSpreadRatio,
    tipTaperRatio: Math.round(tipTaperRatio * 100) / 100,
    knotVariance,
  };
}

export function analyzePalmImage(img: Img): AutoPalm {
  const { width: w, height: h } = img;
  const gray = toGray(img);
  const mask = skinMask(img);
  const mean = boxMean(gray, w, h, 9);
  const dark = darkMap(gray, mean);
  let skinN = 0;
  for (let i = 0; i < mask.length; i++) skinN += mask[i];
  const skinPct = skinN / mask.length;
  const box = palmBBox(mask, w, h);
  const warnings: string[] = [];
  if (skinPct < 0.18) warnings.push('low_skin');
  if (!box) warnings.push('no_palm');
  const fallback: AutoPalm = {
    lines: {} as any,
    mounts: {} as any,
    hasta: 'akasha',
    skinPct,
    aspect: 0,
    quality: 'poor',
    warnings: warnings.length ? warnings : ['no_palm'],
  };
  if (!box) return fallback;
  if (box.x0 <= 1 || box.y0 <= 1 || box.x1 >= w - 2 || box.y1 >= h - 2) warnings.push('cropped');
  const bw = box.x1 - box.x0;
  const bh = box.y1 - box.y0;
  const aspect = bh / Math.max(1, bw);
  const palmTop = Math.round(box.y0 + bh * 0.44);
  const palmBot = box.y1;

  // Darkness stats for thresholds
  let sum = 0;
  let n = 0;
  const vals: number[] = [];
  for (let y = palmTop; y < palmBot; y += 3) {
    for (let x = box.x0; x < box.x1; x += 3) {
      const i = y * w + x;
      if (mask[i]) {
        sum += dark[i];
        n++;
        vals.push(dark[i]);
      }
    }
  }
  const med = n ? sum / n : 8;
  const t = Math.max(9, med * 1.9 + 5);
  if (med < 2.5) warnings.push('flat_light');
  vals.sort((a, b) => a - b);
  const medS = vals.length ? vals[Math.floor(vals.length / 2)] : med;
  const px = (fx: number) => Math.round(box.x0 + bw * fx);
  const py = (fy: number) => Math.round(box.y0 + bh * fy);

  // Thumb side: band with more darkness in lower palm
  let leftD = 0;
  let rightD = 0;
  for (let y = palmTop; y < palmBot; y += 2) {
    for (let x = box.x0; x < box.x0 + bw * 0.3; x += 2) leftD += dark[y * w + x];
  }
  for (let y = palmTop; y < palmBot; y += 2) {
    for (let x = box.x1 - bw * 0.3; x < box.x1; x += 2) rightD += dark[y * w + x];
  }
  const thumbLeft = leftD >= rightD;

  const lifeScan = scanVWithTrace(
    dark,
    w,
    h,
    thumbLeft ? box.x0 : box.x1 - Math.round(bw * 0.3),
    thumbLeft ? box.x0 + Math.round(bw * 0.3) : box.x1,
    palmTop,
    palmBot,
    t
  );
  const lifeCrossV = scanHWithTrace(
    dark,
    w,
    h,
    box.x0,
    box.x1,
    palmTop + Math.round((palmBot - palmTop) * 0.2),
    palmTop + Math.round((palmBot - palmTop) * 0.5),
    t
  );
  lifeScan.det.cross = lifeScan.det.conf > 0.5 && lifeCrossV.det.conf > 0.5;

  const heartScan = scanHWithTrace(
    dark,
    w,
    h,
    px(0.08),
    px(0.97),
    palmTop + 3,
    palmTop + Math.round((palmBot - palmTop) * 0.3),
    t
  );
  const headScan = scanHWithTrace(
    dark,
    w,
    h,
    px(0.15),
    px(0.95),
    palmTop + Math.round((palmBot - palmTop) * 0.35),
    palmTop + Math.round((palmBot - palmTop) * 0.62),
    t
  );
  const bhagyaScan = scanVWithTrace(dark, w, h, px(0.42), px(0.64), palmTop, palmBot, t);
  const suryaScan = scanVWithTrace(dark, w, h, px(0.62), px(0.84), palmTop + 6, palmBot, t);
  const vivahaScan = scanHWithTrace(
    dark,
    w,
    h,
    px(0.7),
    px(0.99),
    palmTop + 3,
    palmTop + Math.round((palmBot - palmTop) * 0.3),
    t
  );
  const swasthyaScan = scanVWithTrace(dark, w, h, px(0.28), px(0.5), palmTop + 10, palmBot, t);

  const crossify = (a: LineDet, b: LineDet) => {
    if (a.conf > 0.5 && b.conf > 0.5) {
      a.cross = true;
      b.cross = true;
    }
  };
  crossify(heartScan.det, bhagyaScan.det);
  crossify(headScan.det, bhagyaScan.det);
  crossify(headScan.det, suryaScan.det);
  crossify(headScan.det, lifeScan.det);

  const lines: Record<RekhaKey, LineDet> = {
    ayu: lifeScan.det,
    buddhi: headScan.det,
    hridaya: heartScan.det,
    bhagya: bhagyaScan.det,
    surya: suryaScan.det,
    vivaha: vivahaScan.det,
    swasthya: swasthyaScan.det,
  };

  const lineTraces: Record<RekhaKey, TracePoint[]> = {
    ayu: lifeScan.trace,
    buddhi: headScan.trace,
    hridaya: heartScan.trace,
    bhagya: bhagyaScan.trace,
    surya: suryaScan.trace,
    vivaha: vivahaScan.trace,
    swasthya: swasthyaScan.trace,
  };

  const med2 = Math.max(1, medS);
  const rad = Math.max(6, Math.round(bw * 0.07));
  const M = (fx: number, fy: number) => mountLevel(dark, mask, w, h, px(fx), py(fy), rad, med2);

  const mGuru = M(0.24, 0.5);
  const mShani = M(0.42, 0.5);
  const mSurya = M(0.62, 0.5);
  const mBudha = M(0.82, 0.5);
  const mMangalPos = M(0.5, 0.6);
  const mMangalNeg = M(thumbLeft ? 0.34 : 0.66, 0.78);
  const mChandra = M(thumbLeft ? 0.9 : 0.1, 0.68);
  const mShukra = M(thumbLeft ? 0.14 : 0.86, 0.66);
  const mKetuRahu = M(0.5, 0.92);

  const mounts: Record<ParvatKey, ParvatObs> = {
    guru: mGuru.obs,
    shani: mShani.obs,
    surya: mSurya.obs,
    budha: mBudha.obs,
    mangalPos: mMangalPos.obs,
    mangalNeg: mMangalNeg.obs,
    chandra: mChandra.obs,
    shukra: mShukra.obs,
    ketuRahu: mKetuRahu.obs,
  };

  const mountCenters: Record<ParvatKey, MountTelemetry> = {
    guru: mGuru.telemetry,
    shani: mShani.telemetry,
    surya: mSurya.telemetry,
    budha: mBudha.telemetry,
    mangalPos: mMangalPos.telemetry,
    mangalNeg: mMangalNeg.telemetry,
    chandra: mChandra.telemetry,
    shukra: mShukra.telemetry,
    ketuRahu: mKetuRahu.telemetry,
  };

  let hasta: HastaType = 'akasha';
  if (skinPct >= 0.2) {
    if (aspect >= 1.75) hasta = 'jala';
    else if (aspect >= 1.5) hasta = 'vayu';
    else if (aspect >= 1.3) hasta = 'agni';
    else hasta = 'prithvi';
  }

  const geo = analyzeFingerAndThumbGeometry(mask, dark, w, h, box, palmTop, palmBot, med2);

  const quality: AutoPalm['quality'] =
    warnings.length === 0 ? 'good' : warnings.includes('no_palm') || warnings.includes('low_skin') ? 'poor' : 'fair';

  const ridgeEnergy =
    Math.round(
      ((lifeScan.det.dark +
        headScan.det.dark +
        heartScan.det.dark +
        bhagyaScan.det.dark +
        suryaScan.det.dark) /
        5) *
        10
    ) / 10;

  return {
    lines,
    mounts,
    hasta,
    skinPct,
    aspect: Math.round(aspect * 100) / 100,
    quality,
    warnings,
    thumbLeft,
    thumbFlex: geo.thumbFlex,
    fingerTip: geo.fingerTip,
    fingerKnots: geo.fingerKnots,
    manibandhaCount: geo.manibandhaCount,
    palmBox: {
      x0: R(box.x0 / Math.max(1, w)),
      y0: R(box.y0 / Math.max(1, h)),
      x1: R(box.x1 / Math.max(1, w)),
      y1: R(box.y1 / Math.max(1, h)),
    },
    mountCenters,
    lineTraces,
    metrics: {
      meanContrast: Math.round(med * 10) / 10,
      ridgeEnergy,
      thumbSpreadRatio: geo.thumbSpreadRatio,
      tipTaperRatio: geo.tipTaperRatio,
      knotVariance: geo.knotVariance,
    },
  };
}
