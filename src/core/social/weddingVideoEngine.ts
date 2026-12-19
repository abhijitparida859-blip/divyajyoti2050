// ============================================================================
//  DIVYAJYOTI V2 — MULTI-DURATION 9:16 6-STYLE WEDDING VIDEO ENGINE (₹0)
//  • Supports 6 Distinct Studio Opening Choreographies:
//      palace_doors_tassel | velvet_curtains_spotlight | lotus_bloom_mandala
//      gold_book_pages | botanical_vogue_parallax | baraat_parade_scroll
//  • Supports User-Selectable Duration: 5s | 10s | 15s | 20s | 30s | 60s
//    with proportionally scaled 4-Act Pacing:
//      Act 1 (0%–25%):  Chosen Opening Scene + Sacred Emblem & Date Reveal
//      Act 2 (19%–52%): Sacred Emblem + Couple Photos + Parents & Muhurta
//      Act 3 (48%–76%): Staggered Animated Karyasuchi Timeline + Dress Code
//      Act 4 (72%–100%): Up to 10+10 Family Showcase + Venue + Guna + QR Finale
//  • Zero hardcoded dummy people — optional fields omitted cleanly when blank.
//  • Recorded music tracks (royalMusicStudio.ts) + Own Song + Chorus Offset Trimmer —
//    Cancelable 720×1280 @ 30fps MP4/WebM Recording!
// ============================================================================
import { saveVideoBlob, shareVideoBlob } from '../share/mobilePosterShare';
import { createRichMusicExportTrack } from './royalMusicStudio';
import { getOfficialAppBrandName, type LangCode } from './royalWishCatalog';
import {
  drawCircularPhoto,
  drawQrSquare,
  drawSacredEmblemMedallion,
  drawTraditionalCoupleAndMotifs,
  drawWeddingBackdrop,
  drawWeddingSceneTransition,
  roundedPath,
} from './weddingArtPainters';
import {
  getWeddingCeremonyMeta,
  getWeddingDesignMeta,
  MAX_FAMILY_MEMBERS_PER_SIDE,
  type WeddingFamilyMember,
  type WeddingInviteSpec,
  type WeddingThemePalette,
} from './weddingInviteCatalog';
import {
  buildVenueMapsUrl,
  formatFamilyListSummary,
  parseWeddingDateParts,
  preloadWeddingAssets,
  toWeddingDigits,
  type LoadedWeddingAssets,
} from './weddingInviteRenderer';
import { APP_PLAY_STORE_URL } from '../appLinks';

export const WEDDING_VIDEO_DURATION_SEC = 15;
const PLAY_STORE_URL = APP_PLAY_STORE_URL;

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function easeOut(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function fitLine(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  const clean = (text || '').trim();
  if (!clean || ctx.measureText(clean).width <= maxW) return clean;
  const glyphs = Array.from(clean);
  let lo = 1;
  let hi = glyphs.length;
  let best = `${glyphs[0] || ''}…`;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const cand = `${glyphs.slice(0, mid).join('').trimEnd()}…`;
    if (ctx.measureText(cand).width <= maxW) {
      best = cand;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let curr = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${curr} ${words[i]}`;
    if (ctx.measureText(next).width <= maxW) {
      curr = next;
    } else {
      lines.push(curr);
      curr = words[i];
      if (lines.length >= maxLines - 1) {
        for (let k = i + 1; k < words.length; k++) {
          const c2 = `${curr} ${words[k]}`;
          if (ctx.measureText(c2).width <= maxW - 14) curr = c2;
          else {
            curr = `${curr}…`;
            break;
          }
        }
        break;
      }
    }
  }
  if (lines.length < maxLines && curr) lines.push(curr);
  return lines.slice(0, maxLines);
}

function drawPetalShower(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  pal: WeddingThemePalette
): void {
  ctx.save();
  for (let i = 0; i < 20; i++) {
    const seedX = ((i * 137.5) % 100) / 100;
    const speed = 0.075 + (i % 5) * 0.024;
    const yNorm = (i * 0.19 + t * speed) % 1.08;
    const px = seedX * W + Math.sin(t * 2.1 + i) * 22;
    const py = yNorm * H - 20;
    ctx.globalAlpha = 0.4 + 0.25 * Math.sin(t * 3 + i);
    ctx.fillStyle = i % 3 === 0 ? pal.floralA : i % 3 === 1 ? pal.goldBright : pal.floralB;
    ctx.beginPath();
    ctx.ellipse(px, py, 6.5, 3.8, t * 1.8 + i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawQrFinaleFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: WeddingInviteSpec,
  pal: WeddingThemePalette,
  fontSans: string
): void {
  const barY = H - 144;
  ctx.save();
  ctx.fillStyle = pal.footerBg;
  roundedPath(ctx, 44, barY, W - 88, 96, 18);
  ctx.fill();
  ctx.strokeStyle = pal.goldMain;
  ctx.lineWidth = 2;
  ctx.stroke();

  const qrSize = 72;
  if (spec.includeMapsQr) {
    drawQrSquare(ctx, buildVenueMapsUrl(spec.venueName, spec.venueAddress), 58, barY + 12, qrSize, '#0f172a');
  }
  drawQrSquare(ctx, PLAY_STORE_URL, W - 58 - qrSize, barY + 12, qrSize, '#1e1b4b');

  const appName = getOfficialAppBrandName(spec.language, spec.stateEn);
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.footerInk;
  ctx.font = `800 16px ${fontSans}`;
  ctx.fillText(
    fitLine(
      ctx,
      spec.includeMapsQr
        ? spec.language === 'or'
          ? '📍 ବାମ QR: ମଣ୍ଡପ • ଡାହାଣ QR: ଦିବ୍ୟଜ୍ୟୋତି'
          : spec.language === 'hi'
          ? '📍 बायाँ QR: वेन्यू मैप • दायाँ QR: दिव्यज्योति'
          : '📍 Left QR: Map • Right QR: DivyaJyoti'
        : appName,
      W - 260
    ),
    W / 2,
    barY + 38
  );
  ctx.font = `700 14px ${fontSans}`;
  ctx.globalAlpha = 0.88;
  ctx.fillText(fitLine(ctx, [spec.hashtag, appName].filter((s) => (s || '').trim()).join(' • '), W - 260), W / 2, barY + 68);
  ctx.restore();
}

/**
 * Renders a single animation frame (720×1280 9:16 portrait) for `t` in [0, spec.durationSec].
 */
export function renderWeddingVideoFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  spec: WeddingInviteSpec,
  assets: LoadedWeddingAssets
): void {
  const totalSec = Math.max(5, spec.durationSec || WEDDING_VIDEO_DURATION_SEC);
  const p = clamp01(t / totalSec);
  const lang: LangCode = spec.language;
  const pal = getWeddingDesignMeta(spec.themeId);
  const emblemId = spec.sacredEmblem || pal.defaultEmblem;
  const videoStyle = spec.videoStyle || pal.defaultVideoStyle;
  const ceremony = getWeddingCeremonyMeta(spec.ceremonyId);
  const dateP = parseWeddingDateParts(spec.weddingDateStr, lang);

  const gInit = (spec.groomName || 'G').trim().charAt(0).toUpperCase();
  const bInit = (spec.brideName || 'B').trim().charAt(0).toUpperCase();
  const coupleMonogram = `${gInit} ❤️ ${bInit}`;

  const fontSerif = "'Cormorant Garamond', 'Playfair Display', 'Noto Serif', serif";
  const fontSans = "'Outfit', 'Noto Sans Oriya', 'Noto Sans Devanagari', sans-serif";

  // Continuous Luxury Heritage / Modern Backdrop + Petal Rain at steady natural speed
  drawWeddingBackdrop(ctx, W, H, pal, lang, fontSans, t);
  drawPetalShower(ctx, W, H, t, pal);

  // Permanent Top Mantra Ribbon
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.inkAccent;
  ctx.font = `800 18px ${fontSans}`;
  ctx.fillText(fitLine(ctx, ceremony.topBlessing[lang], W - 120), W / 2, 118);

  // Always show QR footer cleanly from Scene 2 onward
  if (p >= 0.18) {
    ctx.save();
    ctx.globalAlpha = easeOut((p - 0.18) / 0.06);
    drawQrFinaleFooter(ctx, W, H, spec, pal, fontSans);
    ctx.restore();
  }

  // ── ACT 2 (19% -> 53%): SACRED EMBLEM + COUPLE + PARENTS REVEAL ──
  if (p >= 0.18 && p <= 0.54) {
    const enter = easeOut((p - 0.18) / 0.06);
    const exitAlpha = p > 0.48 ? clamp01(1 - (p - 0.48) / 0.06) : 1;
    ctx.save();
    ctx.globalAlpha = enter * exitAlpha;
    const shiftY = (1 - enter) * 28;

    drawSacredEmblemMedallion(ctx, W / 2, 224 + shiftY, 64, emblemId, assets.emblemImg, pal, coupleMonogram, fontSerif);

    // Couple Photo Cameos or Crest
    const py = 360 + shiftY;
    if (assets.groomPhoto || assets.bridePhoto) {
      if (assets.groomPhoto) {
        drawCircularPhoto(ctx, assets.groomPhoto, W / 2 - 78, py, 50, pal.goldMain, 4);
      }
      if (assets.bridePhoto) {
        drawCircularPhoto(ctx, assets.bridePhoto, W / 2 + 78, py, 50, pal.goldMain, 4);
      }
      ctx.font = `700 26px ${fontSans}`;
      ctx.fillText('💞', W / 2, py + 9);
    } else {
      ctx.fillStyle = pal.cardFill;
      roundedPath(ctx, W / 2 - 150, py - 24, 300, 48, 24);
      ctx.fill();
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = pal.inkTitle;
      ctx.font = `900 20px ${fontSans}`;
      ctx.fillText(fitLine(ctx, `${ceremony.emoji} ${ceremony.label[lang]}`, 276), W / 2, py + 7);
    }

    // Main Formal Card Box
    const boxY = 440 + shiftY;
    roundedPath(ctx, 56, boxY, W - 112, 540, 26);
    ctx.fillStyle = pal.cardFill;
    ctx.fill();
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const gFull = spec.groomNickName ? `${spec.groomName} (${spec.groomNickName})` : spec.groomName;
    const bFull = spec.brideNickName ? `${spec.brideName} (${spec.brideNickName})` : spec.brideName;

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText(fitLine(ctx, ceremony.inviteVerb[lang], W - 150), W / 2, boxY + 46);

    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 38px ${fontSerif}`;
    ctx.fillText(fitLine(ctx, gFull, W - 150), W / 2, boxY + 114);

    const gSub = [spec.groomParents, spec.groomCity].map((s) => (s || '').trim()).filter(Boolean).join(' • ');
    if (gSub) {
      ctx.fillStyle = pal.inkBody;
      ctx.font = `600 18px ${fontSans}`;
      ctx.fillText(fitLine(ctx, gSub, W - 150), W / 2, boxY + 148);
    }

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 24px ${fontSerif}`;
    ctx.fillText(lang === 'or' ? '♥ ସହିତ ♥' : lang === 'hi' ? '♥ संग ♥' : '♥ WITH ♥', W / 2, boxY + 196);

    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 38px ${fontSerif}`;
    ctx.fillText(fitLine(ctx, bFull, W - 150), W / 2, boxY + 248);

    const bSub = [spec.brideParents, spec.brideCity].map((s) => (s || '').trim()).filter(Boolean).join(' • ');
    if (bSub) {
      ctx.fillStyle = pal.inkBody;
      ctx.font = `600 18px ${fontSans}`;
      ctx.fillText(fitLine(ctx, bSub, W - 150), W / 2, boxY + 282);
    }

    // Highlighted Date & Hashtag Pill
    roundedPath(ctx, 96, boxY + 322, W - 192, 118, 18);
    ctx.fillStyle = pal.isLight ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 25px ${fontSans}`;
    ctx.fillText(fitLine(ctx, `📅 ${dateP.fullFormatted}`, W - 220), W / 2, boxY + 366);
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 21px ${fontSans}`;
    ctx.fillText(
      fitLine(ctx, [`⏰ ${toWeddingDigits(spec.muhurtaTimeStr, lang)}`, spec.hashtag].filter(Boolean).join('  •  '), W - 220),
      W / 2,
      boxY + 408
    );

    drawTraditionalCoupleAndMotifs(ctx, W, boxY + 516, spec.themeId, pal, fontSans, emblemId);
    ctx.restore();
  }

  // ── ACT 3 (48% -> 77%): ANIMATED KARYASUCHI / PROGRAMME TIMELINE ──
  if (p >= 0.48 && p <= 0.78) {
    const enter = easeOut((p - 0.48) / 0.055);
    const exitAlpha = p > 0.72 ? clamp01(1 - (p - 0.72) / 0.06) : 1;
    ctx.save();
    ctx.globalAlpha = enter * exitAlpha;

    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 36px ${fontSerif}`;
    ctx.fillText(
      lang === 'or' ? '✨ ଶୁଭ କାର୍ଯ୍ୟସୂଚୀ (Programme) ✨' : lang === 'hi' ? '✨ मांगलिक कार्यक्रम सूची ✨' : '✨ Wedding Programme Schedule ✨',
      W / 2,
      204
    );

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText(fitLine(ctx, `${spec.groomName} ❤️ ${spec.brideName} • ${spec.hashtag}`, W - 120), W / 2, 240);

    const activeProgs = spec.programmes.filter((item) => item.enabled).slice(0, 6);
    activeProgs.forEach((prog, idx) => {
      const rowEnter = easeOut((p - (0.495 + idx * 0.024)) / 0.045);
      if (rowEnter <= 0.02) return;
      const dp = parseWeddingDateParts(prog.dateStr, lang);
      const ry = 278 + idx * 124;
      const offsetX = (1 - rowEnter) * 44;

      ctx.save();
      ctx.globalAlpha *= rowEnter;
      roundedPath(ctx, 56 + offsetX, ry, W - 112, 104, 20);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.goldMain;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.inkTitle;
      ctx.font = `900 22px ${fontSans}`;
      ctx.fillText(fitLine(ctx, prog.title[lang], W - 170), 82 + offsetX, ry + 42);

      ctx.fillStyle = pal.inkAccent;
      ctx.font = `800 19px ${fontSans}`;
      ctx.fillText(
        fitLine(ctx, `📅 ${dp.fullFormatted}  •  ⏰ ${toWeddingDigits(prog.timeStr, lang)}`, W - 170),
        82 + offsetX,
        ry + 78
      );
      ctx.restore();
    });

    if (spec.dressCode.trim()) {
      roundedPath(ctx, 84, H - 246, W - 168, 72, 18);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.goldSoft;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `800 17px ${fontSans}`;
      ctx.fillText(
        fitLine(ctx, `✨ ${lang === 'or' ? 'ପୋଷାକ' : lang === 'hi' ? 'ड्रेस कोड' : 'Dress Code'}: ${spec.dressCode}`, W - 200),
        W / 2,
        H - 204
      );
    }

    ctx.restore();
  }

  // ── ACT 4 (72% -> 100%): VENUE, UP TO 10+10 FAMILY SHOWCASE & QR FINALE ──
  if (p >= 0.72) {
    const enter = easeOut((p - 0.72) / 0.06);
    ctx.save();
    ctx.globalAlpha = enter;

    drawSacredEmblemMedallion(ctx, W / 2, 212, 60, emblemId, assets.emblemImg, pal, coupleMonogram, fontSerif);

    roundedPath(ctx, 56, 304, W - 112, 696, 26);
    ctx.fillStyle = pal.cardFill;
    ctx.fill();
    ctx.strokeStyle = pal.goldMain;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.inkAccent;
    ctx.font = `900 20px ${fontSans}`;
    ctx.fillText(
      lang === 'or' ? '🏛️ ଶୁଭ ବିବାହ ମଣ୍ଡପ ଓ ପରିବାର' : lang === 'hi' ? '🏛️ शुभ विवाह स्थल एवं परिवार' : '🏛️ Mandap Venue & Family Welcome',
      W / 2,
      348
    );

    ctx.fillStyle = pal.inkTitle;
    ctx.font = `900 30px ${fontSerif}`;
    ctx.fillText(fitLine(ctx, spec.venueName, W - 150), W / 2, 396);

    if (spec.venueAddress.trim()) {
      ctx.fillStyle = pal.inkBody;
      ctx.font = `700 18px ${fontSans}`;
      ctx.fillText(fitLine(ctx, spec.venueAddress, W - 150), W / 2, 430);
    }

    if (spec.rsvpPhone.trim()) {
      ctx.fillStyle = pal.inkAccent;
      ctx.font = `800 19px ${fontSans}`;
      ctx.fillText(`📞 RSVP: ${toWeddingDigits(spec.rsvpPhone, lang)}`, W / 2, 462);
    }

    // Kundali Milan Seal Line
    roundedPath(ctx, 96, 482, W - 192, 64, 16);
    ctx.fillStyle = pal.isLight ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = pal.goldSoft;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = pal.inkTitle;
    ctx.font = `800 18px ${fontSans}`;
    ctx.fillText(
      fitLine(
        ctx,
        `☾ ${toWeddingDigits(spec.totalGunaScore, lang)}/${toWeddingDigits(36, lang)} ${lang === 'or' ? 'ଗୁଣ' : lang === 'hi' ? 'गुण' : 'Guna'}  •  ${toWeddingDigits(spec.holisticPct, lang)}% ${lang === 'or' ? 'ମଙ୍ଗଳ ମେଳକ' : lang === 'hi' ? 'शुभ मिलान' : 'Match'} ☽`,
        W - 220
      ),
      W / 2,
      521
    );

    const groomMembers = (spec.groomFamilyMembers || []).filter((m) => m.name.trim()).slice(0, MAX_FAMILY_MEMBERS_PER_SIDE);
    const brideMembers = (spec.brideFamilyMembers || []).filter((m) => m.name.trim()).slice(0, MAX_FAMILY_MEMBERS_PER_SIDE);
    const hasFamily = groomMembers.length > 0 || brideMembers.length > 0;

    if (hasFamily) {
      // Dedicated Two-Column Up to 10+10 Family Blessings Box
      const fTop = 566;
      const fH = 224;
      roundedPath(ctx, 84, fTop, W - 168, fH, 18);
      ctx.fillStyle = pal.isLight ? 'rgba(255,255,255,0.68)' : 'rgba(0,0,0,0.24)';
      ctx.fill();
      ctx.strokeStyle = pal.goldSoft;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(W / 2, fTop + 14);
      ctx.lineTo(W / 2, fTop + fH - 14);
      ctx.stroke();

      const colW = (W - 216) / 2;
      const paintSideCol = (cxCol: number, title: string, list: WeddingFamilyMember[]) => {
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.inkAccent;
        ctx.font = `900 17px ${fontSans}`;
        ctx.fillText(title, cxCol, fTop + 30);
        const textSummary = formatFamilyListSummary(list) || '—';
        ctx.fillStyle = pal.inkBody;
        ctx.font = `700 14px ${fontSans}`;
        const lines = wrapLines(ctx, textSummary, colW - 12, 6);
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, cxCol, fTop + 58 + idx * 24);
        });
      };

      paintSideCol(
        W * 0.295,
        lang === 'or'
          ? `👨‍👩‍👦 ବର ପକ୍ଷ (${toWeddingDigits(groomMembers.length, lang)}/${toWeddingDigits(10, lang)})`
          : lang === 'hi'
          ? `👨‍👩‍👦 वर पक्ष (${toWeddingDigits(groomMembers.length, lang)}/${toWeddingDigits(10, lang)})`
          : `👨‍👩‍👦 Groom Side (${groomMembers.length}/10)`,
        groomMembers
      );
      paintSideCol(
        W * 0.705,
        lang === 'or'
          ? `👨‍👩‍👧 କନ୍ୟା ପକ୍ଷ (${toWeddingDigits(brideMembers.length, lang)}/${toWeddingDigits(10, lang)})`
          : lang === 'hi'
          ? `👨‍👩‍👧 वधू पक्ष (${toWeddingDigits(brideMembers.length, lang)}/${toWeddingDigits(10, lang)})`
          : `👨‍👩‍👧 Bride Side (${brideMembers.length}/10)`,
        brideMembers
      );

      drawTraditionalCoupleAndMotifs(ctx, W, 876, spec.themeId, pal, fontSans, emblemId);

      if (spec.awaitingPresenceBy.trim()) {
        ctx.fillStyle = pal.inkTitle;
        ctx.font = `900 20px ${fontSans}`;
        ctx.fillText(fitLine(ctx, spec.awaitingPresenceBy, W - 150), W / 2, 926);
      }
    } else {
      drawTraditionalCoupleAndMotifs(ctx, W, 682, spec.themeId, pal, fontSans, emblemId);

      if (spec.complimentsFrom.trim()) {
        ctx.fillStyle = pal.inkAccent;
        ctx.font = `900 19px ${fontSans}`;
        ctx.fillText(
          lang === 'or' ? '🙏 ଶୁଭେଚ୍ଛାସହ (With Best Compliments):' : lang === 'hi' ? '🙏 स्नेही परिवार (Compliments):' : '🙏 With Best Compliments from:',
          W / 2,
          752
        );
        ctx.fillStyle = pal.inkBody;
        ctx.font = `700 19px ${fontSans}`;
        ctx.fillText(fitLine(ctx, spec.complimentsFrom, W - 150), W / 2, 788);
      }

      if (spec.awaitingPresenceBy.trim()) {
        ctx.fillStyle = pal.inkTitle;
        ctx.font = `900 22px ${fontSans}`;
        ctx.fillText(fitLine(ctx, spec.awaitingPresenceBy, W - 150), W / 2, 856);
      }
    }

    ctx.fillStyle = pal.inkAccent;
    ctx.font = `800 17px ${fontSans}`;
    ctx.fillText(
      lang === 'or'
        ? '👇 ତଳେ ଥିବା QR ସ୍କାନ୍ କରି ମଣ୍ଡପ ରାସ୍ତା ଦେଖନ୍ତୁ'
        : lang === 'hi'
        ? '👇 नीचे दिया वेन्यू मैप QR स्कैन करें'
        : '👇 Scan QR below for Google Maps Directions',
      W / 2,
      972
    );

    ctx.restore();
  }

  // ── ACT 1 OVERLAY (0% -> 25%): 6-STYLE OPENING CHOREOGRAPHY ──
  if (p < 0.25) {
    const openProg = clamp01((p - 0.03) / 0.22);
    drawWeddingSceneTransition(
      ctx,
      W,
      H,
      videoStyle,
      openProg,
      pal,
      coupleMonogram,
      dateP.shortNumeric,
      emblemId,
      assets.emblemImg,
      fontSerif,
      fontSans
    );
  }

  if (spec.showPreviewWatermark) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.35);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.font = "900 34px 'Outfit', sans-serif";
    ctx.fillText('DIVYAJYOTI PREVIEW', 0, -140);
    ctx.fillText('DIVYAJYOTI PREVIEW', 0, 140);
    ctx.restore();
  }
}

export async function exportWeddingVideoBlob(
  spec: WeddingInviteSpec,
  onProgress?: (pct: number, elapsedSec?: number, totalSec?: number) => void,
  cancelSignal?: { cancelled: boolean }
): Promise<{ blob: Blob; ext: 'mp4' | 'webm' } | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const rec = (window as unknown as { MediaRecorder?: typeof MediaRecorder }).MediaRecorder;
  const testCanvas = document.createElement('canvas') as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream };
  if (!rec || typeof testCanvas.captureStream !== 'function') return null;

  const durationSec = Math.max(5, spec.durationSec || WEDDING_VIDEO_DURATION_SEC);
  const W = 720;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const assets = await preloadWeddingAssets({ ...spec, showPreviewWatermark: false });
  if (cancelSignal?.cancelled) return null;

  const captureCanvas = canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream };
  const stream = captureCanvas.captureStream(30);

  let audioCleanup: (() => void) | null = null;
  const music = await createRichMusicExportTrack(
    spec.musicTrackId,
    durationSec,
    spec.customAudioUrl,
    spec.customAudioStartSec || 0
  );
  if (music.track) {
    stream.addTrack(music.track);
    audioCleanup = music.stop;
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find((m) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';
  const ext: 'mp4' | 'webm' = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 3_400_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise((resolve) => {
    let rafId = 0;
    const startMs = performance.now();
    const totalMs = durationSec * 1000;

    recorder.onstop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (audioCleanup) audioCleanup();
      stream.getTracks().forEach((tr) => tr.stop());
      if (cancelSignal?.cancelled) {
        resolve(null);
        return;
      }
      onProgress?.(100, durationSec, durationSec);
      const blob = new Blob(chunks, { type: chosenMime.split(';')[0] });
      resolve(blob.size > 0 ? { blob, ext } : null);
    };

    recorder.onerror = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (audioCleanup) audioCleanup();
      stream.getTracks().forEach((tr) => tr.stop());
      resolve(null);
    };

    const tick = () => {
      if (cancelSignal?.cancelled) {
        if (recorder.state !== 'inactive') recorder.stop();
        else resolve(null);
        return;
      }
      const elapsedMs = performance.now() - startMs;
      const elapsedSec = Math.min(durationSec, elapsedMs / 1000);
      renderWeddingVideoFrame(ctx, W, H, elapsedSec, { ...spec, showPreviewWatermark: false }, assets);
      onProgress?.(Math.min(99, Math.round((elapsedMs / totalMs) * 100)), elapsedSec, durationSec);
      if (elapsedMs < totalMs) {
        rafId = requestAnimationFrame(tick);
      } else if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    renderWeddingVideoFrame(ctx, W, H, 0, { ...spec, showPreviewWatermark: false }, assets);
    recorder.start(250);
    rafId = requestAnimationFrame(tick);
  });
}

export async function downloadOrShareWeddingVideo(
  spec: WeddingInviteSpec,
  action: 'download' | 'share',
  onProgress?: (pct: number, elapsedSec?: number, totalSec?: number) => void,
  cancelSignal?: { cancelled: boolean }
): Promise<'shared' | 'downloaded' | 'unsupported' | 'cancelled'> {
  const res = await exportWeddingVideoBlob(spec, onProgress, cancelSignal);
  if (cancelSignal?.cancelled) return 'cancelled';
  if (!res) return 'unsupported';
  const durationTag = `${spec.durationSec || WEDDING_VIDEO_DURATION_SEC}s`;
  const fileName = `DivyaJyoti-${spec.ceremonyId}-${durationTag}-${spec.groomName.replace(/\s+/g, '_')}-${spec.brideName.replace(/\s+/g, '_')}.${res.ext}`;
  const appName = getOfficialAppBrandName(spec.language, spec.stateEn);
  const caption =
    spec.language === 'or'
      ? `💍 ${spec.groomName} ❤️ ${spec.brideName} — 9:16 (${durationTag}) ଶୁଭ ବିବାହ ଭିଡିଓ ନିମନ୍ତ୍ରଣ\n${PLAY_STORE_URL}`
      : spec.language === 'hi'
      ? `💍 ${spec.groomName} ❤️ ${spec.brideName} — शाही 9:16 (${durationTag}) विवाह निमंत्रण वीडियो\n${PLAY_STORE_URL}`
      : `💍 ${spec.groomName} ❤️ ${spec.brideName} — Royal 9:16 (${durationTag}) Wedding Video Invite\n${PLAY_STORE_URL}`;

  if (action === 'download') {
    await saveVideoBlob(res.blob, fileName);
    return 'downloaded';
  }
  const shareRes = await shareVideoBlob({ blob: res.blob, fileName, title: appName, caption });
  return shareRes === 'native_android' || shareRes === 'web_share' ? 'shared' : 'downloaded';
}
