import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every file in public/ ships inside the Android app, so a file that no code, html or manifest
// names only makes the app bigger. Files named through a pattern (the studio tunes `${id}.mp3`,
// shrine and wedding pictures from their catalogues, icons) are matched by their id or folder.
const ROOT = process.cwd();
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const sources = [
  ...walk(join(ROOT, 'src')).filter((p) => !p.includes(`${sep}tests${sep}`)),
  join(ROOT, 'index.html'),
  ...walk(join(ROOT, 'public')).filter((p) => /\.(html|json|js)$/.test(p)),
  join(ROOT, 'setup_android.cjs'),
  join(ROOT, 'vite.config.ts'),
].map((p) => readFileSync(p, 'utf8'));
const allText = sources.join('\n');

describe('public assets', () => {
  it('ships no picture, sound or texture that nothing uses', () => {
    const unused = walk(join(ROOT, 'public'))
      .filter((p) => /\.(jpe?g|png|webp|mp3|wav|glb|gltf|svg)$/i.test(p))
      .filter((p) => {
        const rel = relative(join(ROOT, 'public'), p).split(sep).join('/');
        const name = rel.split('/').pop()!;
        const stem = name.replace(/\.[^.]+$/, '');
        if (allText.includes(name) || allText.includes(rel)) return false;
        if (rel.startsWith('audio/studio/')) return !allText.includes(`'${stem}'`);
        // Jap Mala looks: `bg-${look}-${dark or light}`, `beads-${mala}`, `tower-${dark or light}`
        if (rel.startsWith('textures/mala/') && /^(bg|beads|tower)-/.test(stem)) return !stem.split('-').slice(1).every((part) => allText.includes(`'${part}'`));
        const folder = rel.split('/').slice(0, -1).join('/');
        return !(folder && allText.includes(`${folder}/`) && allText.includes(stem));
      });
    expect(unused).toEqual([]);
  });
});
