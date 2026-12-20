import React from 'react';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PersonNameField } from '../components/common/PersonNameField';
import { getLocalizedNativeName, transliterateName } from '../localization/nameTransliteration';
import { MAX_SPELLINGS, nameSpellings, pickSpelling, spellingsOfWord } from '../localization/nameSpelling';
import { NAME_SPELLINGS_KEY } from '../localization/nameMemory';
import { guessesFrom, startVoiceName, stopVoiceName } from '../localization/voiceNameCapture';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal('window', {
    localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) },
  });
});
afterEach(() => {
  stopVoiceName();
  vi.unstubAllGlobals();
});

describe('names written in English letters', () => {
  it('get the right Hindi and Odia letters without a special English spelling', () => {
    const want: [string, string, string][] = [
      ['Madhuri', 'माधुरी', 'ମାଧୁରୀ'],
      ['Usha', 'उषा', 'ଉଷା'],
      ['Manish', 'मनीष', 'ମନୀଷ'],
      ['Bhagyashree', 'भाग्यश्री', 'ଭାଗ୍ୟଶ୍ରୀ'],
      ['Geetanjali', 'गीतांजलि', 'ଗୀତାଞ୍ଜଳି'],
      ['Gyanendra', 'ज्ञानेंद्र', 'ଜ୍ଞାନେନ୍ଦ୍ର'],
      ['Debashis', 'देवाशीष', 'ଦେବାଶିଷ'],
    ];
    for (const [en, hi, or] of want) expect([en, getLocalizedNativeName(en, 'hi'), getLocalizedNativeName(en, 'or')]).toEqual([en, hi, or]);
  });

  it('offer other spellings, the guess first', () => {
    expect(spellingsOfWord('Sunita', 'hi').slice(0, 2)).toEqual(['सुनीता', 'सुनिता']);
    expect(spellingsOfWord('Gopal', 'or').slice(0, MAX_SPELLINGS)).toContain('ଗୋପାଲ');
    expect(spellingsOfWord('Sunita', 'en')).toEqual([]);
    expect(nameSpellings('A.P.J. Abdul Kalam', 'hi').some((w) => w.index === 0)).toBe(false);
    for (const w of ['Sunita', 'Swayamsiddha', 'Debasmita']) {
      const all = spellingsOfWord(w, 'or');
      expect(new Set(all).size).toBe(all.length);
      expect(all.every((o) => /^[\u0B00-\u0B7F]+$/.test(o))).toBe(true);
    }
  });
});

describe('a spelling the user picked', () => {
  it('stays, comes first next time and goes to the other language', () => {
    expect(pickSpelling('Sunita Sahoo', 'सुनीता साहू', 0, 'सुनिता', 'hi')).toBe('सुनिता साहू');
    expect(kept.has(NAME_SPELLINGS_KEY)).toBe(true);
    expect(getLocalizedNativeName('Sunita', 'hi')).toBe('सुनिता');
    expect(spellingsOfWord('sunita', 'hi')[0]).toBe('सुनिता');
    expect(transliterateName('सुनिता')).toEqual({ en: 'Sunita', hi: 'सुनिता', or: 'ସୁନିତା' });
  });

  it('survives a broken store', () => {
    kept.set(NAME_SPELLINGS_KEY, '{oops');
    expect(getLocalizedNativeName('Sunita', 'hi')).toBe('सुनीता');
  });
});

it('a name typed in the own script is never changed', () => {
  for (const n of ['ଅଭିଜିତ', 'ସୁନିତା', 'ମଧୁରୀ ଦାସ']) expect(getLocalizedNativeName(n, 'or')).toBe(n);
  for (const n of ['सुनिता', 'अभिजित', 'मधुरि']) expect(getLocalizedNativeName(n, 'hi')).toBe(n);
});

describe('a spoken name', () => {
  it('gives several guesses without "my name is" and without doubles', () => {
    const list = guessesFrom(['मेरा नाम सुनीता है', 'सुनीता', 'सुनिता', 'sunil'], 'hi').map((g) => g.name);
    expect(list).toEqual(['सुनीता', 'सुनिता', 'सुनील']);
  });

  it('uses the phone voice typing in the Android app and ignores an old answer', () => {
    const asked: string[][] = [];
    const w = window as unknown as Record<string, any>;
    w.AndroidVoiceBridge = { listen: (id: string, tag: string) => asked.push([id, tag]) };
    const onGuesses = vi.fn();
    const onListening = vi.fn();
    const onProblem = vi.fn();
    startVoiceName({ language: 'or', onGuesses, onListening, onProblem });
    expect(asked[0][1]).toBe('or-IN');
    w.__djOnVoice('old', ['x'], '');
    expect(onGuesses).not.toHaveBeenCalled();
    w.__djOnVoice(asked[0][0], ['ମାଧୁରୀ', 'ମଧୁରୀ'], '');
    expect(onGuesses.mock.calls[0][0].map((g: { name: string }) => g.name)).toEqual(['ମାଧୁରୀ', 'ମଧୁରୀ']);
    expect(onListening.mock.calls).toEqual([[true], [false]]);
    expect(onProblem).not.toHaveBeenCalled();
  });

  it('says plainly when there is no microphone service', () => {
    const onProblem = vi.fn();
    startVoiceName({ language: 'hi', onGuesses: vi.fn(), onListening: vi.fn(), onProblem });
    expect(onProblem).toHaveBeenCalledWith('unsupported');
  });

  it('has its Android side', () => {
    const src = fs.readFileSync('setup_android.cjs', 'utf8');
    expect(src).toContain('addJavascriptInterface(new AndroidVoiceBridge(), "AndroidVoiceBridge")');
    expect(src).toContain('EXTRA_MAX_RESULTS, 5');
    expect(src).toContain('window.__djOnVoice(');
  });
});

it('the name field shows the spellings in the language of the app', () => {
  const draw = (language: 'or' | 'hi' | 'en', value: string) =>
    renderToStaticMarkup(
      <PersonNameField language={language} value={value} onChange={() => {}} maxLength={60} label="n" inputTestId="n" micTestId="m" />,
    );
  expect(draw('hi', 'Madhuri')).toContain('data-spelling="माधुरी"');
  expect(draw('or', 'Madhuri')).toContain('data-spelling="ମାଧୁରୀ"');
  expect(draw('en', 'Madhuri')).not.toContain('data-spelling');
  expect(draw('hi', '')).not.toContain('data-spelling');
});
