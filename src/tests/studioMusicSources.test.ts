import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import {
  ORIGINAL_MUSIC_TRACKS,
  REMOVED_UNVERIFIED_TRACK_IDS,
  ROYAL_MUSIC_TRACKS,
  STUDIO_MUSIC_TRACKS,
  musicCreditLine,
} from '../core/social/royalMusicStudio';
import { ROYAL_WISH_OCCASIONS } from '../core/social/royalWishCatalog';
import {
  WEDDING_CEREMONIES,
  WEDDING_CEREMONY_TRACK_OVERRIDE,
  getRegionalWeddingMusicRecommendation,
} from '../core/social/weddingInviteCatalog';

const ROOT = process.cwd();
const STUDIO_DIR = path.join(ROOT, 'public/audio/studio');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/** Promises the app cannot keep about third-party music, in Odia, Hindi and English. */
const FALSE_PROMISE =
  /copyright[- ]?(free|safe)|claim[- ]?(safe|free)|zero (copyright|claim)|no claims?\b|100% cc0|कॉपीराइट-मुक्त|बिना-कॉपीराइट|कोई क्लेम नहीं|କପିରାଇଟ୍-ମୁକ୍ତ/i;

describe('Status Studio / Milan music — only tracks whose source and licence were checked', () => {
  it('1. 25 recorded tracks, each with its published title, source and (for Free Music Archive) its page', () => {
    expect(ROYAL_MUSIC_TRACKS.length).toBe(25);
    expect(new Set(ROYAL_MUSIC_TRACKS.map((t) => t.id)).size).toBe(25);
    let freePd = 0;
    let fma = 0;
    for (const t of ROYAL_MUSIC_TRACKS) {
      const c = t.credit;
      expect(c, t.id).toBeDefined();
      if (!c) continue;
      expect(['FreePD', 'Free Music Archive']).toContain(c.source);
      // The English name is the title exactly as published; the line beside it names artist + source.
      expect(t.name.en).toBe(c.title);
      expect(t.moodTag.en).toBe(musicCreditLine(c));
      expect(t.moodTag.hi).toBe(t.moodTag.en);
      expect(t.moodTag.or).toBe(t.moodTag.en);
      if (c.source === 'Free Music Archive') {
        fma += 1;
        expect(c.artist).toBeTruthy();
        expect(c.pageUrl).toMatch(/^https:\/\/freemusicarchive\.org\/music\//);
      } else {
        freePd += 1;
        expect(c.pageUrl).toBeUndefined(); // FreePD.com closed in 2025
      }
    }
    expect(freePd).toBe(15);
    expect(fma).toBe(10);
    // The app's own tunes carry no outside credit.
    for (const t of ORIGINAL_MUSIC_TRACKS) expect(t.credit).toBeUndefined();
  });

  it('2. the 5 unproved tracks are gone from the catalog and from disk; every kept track has its file', () => {
    const files = fs.readdirSync(STUDIO_DIR).filter((f) => f.endsWith('.mp3')).sort();
    expect(files).toEqual(ROYAL_MUSIC_TRACKS.map((t) => `${t.id}.mp3`).sort());
    for (const id of REMOVED_UNVERIFIED_TRACK_IDS) {
      expect(STUDIO_MUSIC_TRACKS.some((t) => t.id === id)).toBe(false);
      expect(fs.existsSync(path.join(STUDIO_DIR, `${id}.mp3`))).toBe(false);
    }
  });

  it('3. every default / suggested track id points at a track that exists (no silent fallback)', () => {
    const studioIds = new Set(STUDIO_MUSIC_TRACKS.map((t) => t.id));
    const recordedIds = new Set(ROYAL_MUSIC_TRACKS.map((t) => t.id));
    for (const occ of ROYAL_WISH_OCCASIONS) expect(studioIds.has(occ.defaultTrackId), occ.id).toBe(true);
    for (const c of WEDDING_CEREMONIES) expect(recordedIds.has(c.recommendedTrackId), c.id).toBe(true);
    for (const id of Object.values(WEDDING_CEREMONY_TRACK_OVERRIDE)) expect(recordedIds.has(id as string)).toBe(true);
    for (const st of ['Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Delhi']) {
      for (const c of WEDDING_CEREMONIES) {
        const rec = getRegionalWeddingMusicRecommendation(st, c.id);
        expect(recordedIds.has(rec.recommendedTrackId)).toBe(true);
        expect(rec.tracks[0].id).toBe(rec.recommendedTrackId);
        // Every recorded track exactly once, each showing its artist + source.
        expect(rec.tracks.map((t) => t.id).sort()).toEqual([...recordedIds].sort());
        for (const t of rec.tracks) expect(t.vibeBadge).toEqual(t.moodTag);
      }
    }
  });

  it('4. no screen text promises "copyright-free" or "no claims" for this music', () => {
    for (const rel of [
      'src/components/studio/StatusStudio.tsx',
      'src/components/milan/WeddingInviteStudioModal.tsx',
      'src/core/social/weddingInviteCatalog.ts',
      'src/core/social/royalWishCatalog.ts',
      'src/core/social/royalMusicStudio.ts',
      'src/core/commerce/plans.ts',
    ]) {
      expect(FALSE_PROMISE.test(read(rel)), rel).toBe(false);
    }
  });
});
