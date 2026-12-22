import React from 'react';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { GrahaIcon } from '../components/jataka/look/GrahaArt';
import { MANDAL_GRAHAS } from '../core/jataka/kundaliLook';

describe('Drawings of the nine grahas', () => {
  const draw = (as: 'globe' | 'gem') => renderToStaticMarkup(<>{MANDAL_GRAHAS.map((p) => <GrahaIcon key={p} planet={p} as={as} />)}</>);

  it('every graha has its globe, and every picture it names is in the app', () => {
    const html = draw('globe');
    for (const p of MANDAL_GRAHAS) expect(html).toContain(`data-graha-art="${p}"`);
    const files = [...html.matchAll(/href="(\/textures\/[^"]+)"/g)].map((m) => m[1]);
    expect(files).toHaveLength(7); // Rahu and Ketu are no planets: they are drawn
    for (const f of files) expect(existsSync(`public${f}`), f).toBe(true);
  });

  it('every graha has its gem', () => {
    const html = draw('gem');
    for (const p of MANDAL_GRAHAS) expect(html).toContain(`data-graha-gem="${p}"`);
  });

  it('no two drawings share an id, and every id that is used exists', () => {
    const html = draw('globe') + renderToStaticMarkup(<div />) ;
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(m[1]);
  });
});
