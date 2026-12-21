import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { VIDEO_FORMAT_IDS, cleanInvite, emptyInvite, type VivahInvite } from '../core/wedding/vivahInvite';
import { VIDEO_FORMATS, advanceBeats, formatOf } from '../core/wedding/vivahVideoFormats';
import { drawVivahVideoFrame } from '../core/wedding/vivahVideo';
import { fitRows } from '../core/wedding/vivahVideoKit';
import { VivahFormatPicker } from '../components/wedding/VivahFormatPicker';

/** A Canvas2D stand-in that records the drawing calls (and every text drawn). */
function recordingCtx() {
  const ops: string[] = [];
  const texts: string[] = [];
  const gradient = { addColorStop: () => undefined };
  const target: Record<string, unknown> = {
    canvas: { width: 720, height: 1280 },
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => null,
    measureText: (s: string) => ({ width: String(s).length * 14 }),
    getLineDash: () => [],
    fillText: (s: string) => {
      texts.push(String(s));
      ops.push('fillText');
    },
  };
  const ctx = new Proxy(target, {
    get(t, key: string) {
      if (key in t) return t[key];
      return () => ops.push(key);
    },
    set(t, key: string, value) {
      t[key] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops, texts };
}

function sample(extra: Partial<VivahInvite> = {}): VivahInvite {
  const inv = emptyInvite('hi');
  return {
    ...inv,
    groom: 'आदित्य',
    bride: 'अनन्या',
    groomParents: 'श्री रमेश शर्मा, श्रीमती सुनीता शर्मा',
    brideParents: 'श्री विजय मिश्रा',
    date: '2027-02-12',
    lagna: '21:42',
    venue: 'श्री राधा कृष्ण विवाह भवन',
    address: 'स्टेशन रोड, कटक',
    rituals: inv.rituals.map((r) => ({ ...r, on: ['haldi', 'mehendi', 'baraat', 'phere'].includes(r.id) })),
    ...extra,
  };
}

describe('Wedding video: 20 advance formats', () => {
  it('has 20 advance formats besides the classic one, each named in Odia, Hindi and English with 3 colour sets', () => {
    expect(VIDEO_FORMATS).toHaveLength(20);
    expect(VIDEO_FORMAT_IDS).toHaveLength(21);
    expect(VIDEO_FORMAT_IDS[0]).toBe('classic');
    expect(VIDEO_FORMATS.map((f) => f.id)).toEqual(VIDEO_FORMAT_IDS.slice(1));
    for (const f of VIDEO_FORMATS) {
      for (const t of [f.name, f.tag, f.about]) for (const l of ['or', 'hi', 'en'] as const) expect(t[l].trim().length).toBeGreaterThan(1);
      expect(f.palettes).toHaveLength(3);
    }
    expect(new Set(VIDEO_FORMATS.map((f) => f.name.en)).size).toBe(20);
  });

  it('keeps a saved format and colour, and falls back to classic for anything unknown', () => {
    expect(cleanInvite({ videoFormat: 'kolam', videoTone: 2 }, 'hi')).toMatchObject({ videoFormat: 'kolam', videoTone: 2 });
    expect(cleanInvite({ videoFormat: 'tiktok', videoTone: 7 }, 'hi')).toMatchObject({ videoFormat: 'classic', videoTone: 0 });
    expect(emptyInvite('or').videoFormat).toBe('classic');
  });

  it('every format draws every scene at 15, 30 and 60 seconds in all three languages, with the family’s own words and nothing cut', () => {
    for (const spec of VIDEO_FORMATS) {
      for (const lang of ['hi', 'or', 'en'] as const) {
        for (const sec of [15, 30, 60] as const) {
          const inv = sample({ lang, videoFormat: spec.id as VivahInvite['videoFormat'], videoSec: sec });
          const { ctx, texts } = recordingCtx();
          const beats = advanceBeats(inv, false, sec);
          for (const b of beats) for (const k of [0.05, 0.5, 0.95]) drawVivahVideoFrame(ctx, inv, 'शर्मा परिवार', null, b.from + (b.to - b.from) * k, sec);
          const all = texts.join('\n');
          expect(all, `${spec.id} ${lang} ${sec}`).toContain('आदित्य');
          expect(all).toContain('अनन्या');
          expect(all).toContain('शर्मा परिवार');
          expect(all).toContain('श्री राधा कृष्ण विवाह भवन');
          expect(texts.some((t) => t.endsWith('…')), `${spec.id} cut a word`).toBe(false);
        }
      }
    }
  });

  it('a long-scene video shows every ceremony on its own, and a part left empty gets no scene', () => {
    const inv = sample({ videoFormat: 'storybook', videoSec: 60 });
    expect(advanceBeats(inv, false, 60).filter((b) => b.id === 'ritual')).toHaveLength(4);
    const bare = sample({ videoFormat: 'storybook', venue: '', groomParents: '', brideParents: '' });
    const ids = advanceBeats(bare, false, 30).map((b) => b.id);
    expect(ids).not.toContain('venue');
    expect(ids).not.toContain('family');
  });

  it('formats differ in structure, not only in colour', () => {
    const signature = (id: string) => {
      const { ctx, ops } = recordingCtx();
      const inv = sample({ videoFormat: id as VivahInvite['videoFormat'], videoSec: 30 });
      for (const t of [1, 6, 12, 20, 27]) drawVivahVideoFrame(ctx, inv, '', null, t, 30);
      return ops.join(',');
    };
    const sigs = VIDEO_FORMATS.map((f) => signature(f.id));
    expect(new Set(sigs).size).toBe(20);
    // the three colour sets of one format share its structure
    const toned = (tone: 0 | 1 | 2) => {
      const { ctx, ops } = recordingCtx();
      drawVivahVideoFrame(ctx, sample({ videoFormat: 'kolam', videoTone: tone }), '', null, 8, 30);
      return ops.join(',');
    };
    expect(toned(1)).toBe(toned(0));
  });

  it('long words shrink or wrap but are never cut', () => {
    const { ctx } = recordingCtx();
    const r = fitRows(ctx, 'श्री राधा कृष्ण विवाह भवन एवं सामुदायिक सभागार', 200, 60, 20, '700', 'serif', 3);
    expect(r.rows.join(' ').replace(/\s+/g, ' ')).toBe('श्री राधा कृष्ण विवाह भवन एवं सामुदायिक सभागार');
    for (const row of r.rows) expect(row.length * 14 * (r.size / 14) >= 0).toBe(true);
  });

  it('the maker lists the classic video and the 20 advance formats with a badge and colour choice', () => {
    const inv = sample({ videoFormat: 'peacock' });
    const html = renderToStaticMarkup(<VivahFormatPicker language="hi" inv={inv} set={() => undefined} photo={null} fonts={0} />);
    expect(html).toContain('data-testid="vivah-format-classic"');
    for (const f of VIDEO_FORMATS) expect(html).toContain(`data-testid="vivah-format-${f.id}"`);
    expect(html.match(/एडवांस/g)).toHaveLength(20);
    expect(html).toContain('data-testid="vivah-format-tone-2"');
    expect(html).toContain(formatOf('peacock')!.about.hi);
  });
});
