// The nine looks of the wedding card. Each belongs to one of five drawn frames (vivahArt.ts):
// a palace arch with a marigold toran, a light floral frame, a temple tower with a kolam border,
// a painted scene behind the words, or the couple's own photo. Every look has three colours. A family's own region comes first in the list; every look can be picked anywhere.
// Pictures and borders are drawn by the app; no printer's or other app's design is copied.
import type { ScenicLandscapeKind } from '../social/scenicFramesCatalog';
import type { VivahLookId, VivahTone } from './vivahInvite';

export type LookFrame = 'jharokha' | 'floral' | 'temple' | 'scene' | 'photo';

export interface VivahLook {
  id: VivahLookId;
  frame: LookFrame;
  name: { or: string; hi: string; en: string };
  /** Outer page colours (top → bottom). */
  outer: [string, string];
  /** Paper inside the arch / of the inner pages. */
  paper: [string, string];
  /** Couple's names and headings. */
  ink: string;
  /** Second lines (date, place). */
  text: string;
  gold: [string, string, string];
  /** Guest-name pill. */
  pill: string;
  pillInk: string;
  /** Names drawn on the outer colour (temple frame) need their own colour. */
  outerInk: string;
  /** Temple frame: south gopuram or Odisha rekha deula. */
  tower?: 'gopuram' | 'deula';
  /** Painted scenes behind the video, in order; the first is also behind a 'scene' card. */
  scenes: readonly ScenicLandscapeKind[];
  /** Two more colours of the same look. */
  tones: readonly [Partial<VivahLook>, Partial<VivahLook>];
  /** States where this look is listed first. */
  states: readonly string[];
}

const NORTH_WEST = ['Rajasthan', 'Gujarat', 'Madhya Pradesh', 'Uttar Pradesh', 'Delhi', 'Haryana', 'Punjab', 'Chandigarh', 'Himachal Pradesh', 'Uttarakhand', 'Jammu and Kashmir', 'Ladakh', 'Bihar', 'Jharkhand', 'Chhattisgarh', 'Maharashtra', 'Goa', 'Dadra and Nagar Haveli and Daman and Diu'];
const EAST = ['West Bengal', 'Tripura', 'Assam', 'Andaman and Nicobar Islands', 'Meghalaya', 'Manipur', 'Mizoram', 'Nagaland', 'Arunachal Pradesh', 'Sikkim'];
const SOUTH = ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Puducherry', 'Lakshadweep'];

export const VIVAH_LOOKS: readonly VivahLook[] = [
  {
    id: 'jharokha',
    frame: 'jharokha',
    name: { or: 'ରାଜକୀୟ ଝରୋଖା', hi: 'शाही झरोखा', en: 'Royal arch' },
    outer: ['#8a1426', '#3b0711'],
    paper: ['#fff8e6', '#f6e6c3'],
    ink: '#7a0f1f',
    text: '#4a2a10',
    gold: ['#f7dc8a', '#d4a23c', '#a8761c'],
    pill: '#7a0f1f',
    pillInk: '#ffe9b0',
    outerInk: '#ffe9b0',
    scenes: ['rose_jharokha', 'marigold_arch', 'diya_toran', 'lotus_pond', 'kalash_aarti'],
    tones: [
      { outer: ['#1f3a7a', '#0a1538'], ink: '#1b2f6b', text: '#2c3350', pill: '#1b2f6b', scenes: ['diya_toran', 'moonlit_jasmine', 'lotus_pond', 'marigold_arch', 'kalash_aarti'] },
      { outer: ['#0f5c4a', '#042a21'], ink: '#0c4638', text: '#2f3d2a', pill: '#0c4638', scenes: ['peacock_garden', 'lotus_pond', 'diya_toran', 'marigold_arch', 'kalash_aarti'] },
    ],
    states: [],
  },
  {
    id: 'rajwadi',
    frame: 'jharokha',
    name: { or: 'ରାଜସ୍ଥାନୀ', hi: 'राजस्थानी', en: 'Rajasthani' },
    outer: ['#c2410c', '#6b1d06'],
    paper: ['#fff4dc', '#fbe2b4'],
    ink: '#8a2a06',
    text: '#5a2a08',
    gold: ['#ffe08a', '#e0a02a', '#a86a10'],
    pill: '#8a2a06',
    pillInk: '#fff1c8',
    outerInk: '#fff1c8',
    scenes: ['marigold_arch', 'rose_jharokha', 'diya_toran', 'kalash_aarti', 'peacock_garden'],
    tones: [
      { outer: ['#b01657', '#4f0527'], ink: '#8c0f43', text: '#4a2030', pill: '#8c0f43', scenes: ['rose_jharokha', 'diya_toran', 'marigold_arch', 'kalash_aarti', 'parijat_blossom'] },
      { outer: ['#6b2a8a', '#2a0a3c'], ink: '#54206e', text: '#3d2a48', pill: '#54206e', scenes: ['diya_toran', 'moonlit_jasmine', 'rose_jharokha', 'marigold_arch', 'kalash_aarti'] },
    ],
    states: NORTH_WEST,
  },
  {
    id: 'pastel',
    frame: 'floral',
    name: { or: 'ହାଲୁକା ଫୁଲ', hi: 'मॉडर्न पेस्टल', en: 'Modern pastel' },
    outer: ['#fffaf3', '#f8e6e1'],
    paper: ['#fffaf3', '#f8e6e1'],
    ink: '#7a3a46',
    text: '#7a5a50',
    gold: ['#e8b9ae', '#d39a8c', '#b9786a'],
    pill: '#7a3a46',
    pillInk: '#fff4f1',
    outerInk: '#7a3a46',
    scenes: ['parijat_blossom', 'lotus_pond', 'moonlit_jasmine', 'rose_jharokha', 'diya_toran'],
    tones: [
      { outer: ['#f7faf4', '#dfeadb'], paper: ['#fbfdf8', '#e4eede'], ink: '#35563f', text: '#4c5f4c', gold: ['#b9d0b0', '#86a97c', '#5c7f57'], pill: '#35563f', scenes: ['lotus_pond', 'peacock_garden', 'parijat_blossom', 'moonlit_jasmine', 'diya_toran'] },
      { outer: ['#f6f7fd', '#dfe3f4'], paper: ['#fafbff', '#e6e9f8'], ink: '#3b4579', text: '#4f5673', gold: ['#bcc4e6', '#8e99cc', '#646fa6'], pill: '#3b4579', scenes: ['moonlit_jasmine', 'parijat_blossom', 'lotus_pond', 'rose_jharokha', 'diya_toran'] },
    ],
    states: [],
  },
  {
    id: 'alpana',
    frame: 'floral',
    name: { or: 'ଆଲପନା', hi: 'अल्पना', en: 'Alpana' },
    outer: ['#ffffff', '#fbf1ea'],
    paper: ['#ffffff', '#fbf1ea'],
    ink: '#a3121f',
    text: '#5a2a20',
    gold: ['#e7a1a1', '#c8323c', '#8e1520'],
    pill: '#a3121f',
    pillInk: '#ffffff',
    outerInk: '#a3121f',
    scenes: ['parijat_blossom', 'kalash_aarti', 'lotus_pond', 'diya_toran', 'marigold_arch'],
    tones: [
      { outer: ['#fffdf2', '#fdf0c8'], paper: ['#fffdf2', '#fdf0c8'], ink: '#8a4a06', text: '#5c3c14', gold: ['#f0cf7a', '#d9971f', '#9a6410'], pill: '#8a4a06', scenes: ['marigold_arch', 'kalash_aarti', 'lotus_pond', 'diya_toran', 'parijat_blossom'] },
      { outer: ['#fffafc', '#fbe1ea'], paper: ['#fffafc', '#fbe1ea'], ink: '#9c1b56', text: '#5e2a42', gold: ['#eeaac6', '#cf3f7c', '#8e1c50'], pill: '#9c1b56', scenes: ['rose_jharokha', 'parijat_blossom', 'lotus_pond', 'diya_toran', 'kalash_aarti'] },
    ],
    states: EAST,
  },
  {
    id: 'mandir',
    frame: 'temple',
    name: { or: 'ମନ୍ଦିର ଓ କୋଲମ୍', hi: 'मंदिर व कोलम', en: 'Temple & kolam' },
    outer: ['#14513a', '#0a2a1e'],
    paper: ['#fff8e6', '#f3e6c4'],
    ink: '#0f3b2a',
    text: '#3a3a20',
    gold: ['#f6e1a2', '#e7c66a', '#b08a2a'],
    pill: '#e7c66a',
    pillInk: '#0f3b2a',
    outerInk: '#fff4d6',
    tower: 'gopuram',
    scenes: ['swarna_mandir', 'kalash_aarti', 'hibiscus_temple', 'lotus_pond', 'diya_toran'],
    tones: [
      { outer: ['#8a1426', '#3b0711'], ink: '#6e0f1d', text: '#4a2a18', pillInk: '#5a0d18', scenes: ['hibiscus_temple', 'kalash_aarti', 'swarna_mandir', 'marigold_arch', 'diya_toran'] },
      { outer: ['#4a2a8a', '#1c0d40'], ink: '#3d2374', text: '#3a3050', pillInk: '#2d1758', scenes: ['diya_toran', 'swarna_mandir', 'moonlit_jasmine', 'kalash_aarti', 'lotus_pond'] },
    ],
    states: SOUTH,
  },
  {
    id: 'pattachitra',
    frame: 'temple',
    name: { or: 'ପଟ୍ଟଚିତ୍ର', hi: 'पट्टचित्र', en: 'Pattachitra' },
    outer: ['#9a1b22', '#5a0a10'],
    paper: ['#fff4d0', '#f7e2a6'],
    ink: '#7a0f16',
    text: '#4a2410',
    gold: ['#fbe08a', '#f2c230', '#b8860b'],
    pill: '#f2c230',
    pillInk: '#5a0a10',
    outerInk: '#fff1c0',
    tower: 'deula',
    scenes: ['hibiscus_temple', 'kalash_aarti', 'swarna_mandir', 'lotus_pond', 'diya_toran'],
    tones: [
      { outer: ['#14513a', '#0a2a1e'], ink: '#0f3b2a', text: '#34402a', pillInk: '#0a2a1e', scenes: ['swarna_mandir', 'lotus_pond', 'kalash_aarti', 'hibiscus_temple', 'diya_toran'] },
      { outer: ['#1d3f7c', '#0a1a3c'], ink: '#17336a', text: '#2e3a50', pillInk: '#0a1a3c', scenes: ['diya_toran', 'swarna_mandir', 'lotus_pond', 'kalash_aarti', 'moonlit_jasmine'] },
    ],
    states: ['Odisha'],
  },
  {
    id: 'mahal',
    frame: 'scene',
    name: { or: 'ଦୀପ ରାତି', hi: 'रोशनी की रात', en: 'Night of lights' },
    outer: ['#3a1240', '#16061e'],
    paper: ['#fff8e9', '#f3e3c8'],
    ink: '#5a1a4c',
    text: '#43283c',
    gold: ['#ffe7a6', '#dfae48', '#a8761c'],
    pill: '#e7c066',
    pillInk: '#3a1240',
    outerInk: '#fff3d4',
    scenes: ['diya_toran', 'rose_jharokha', 'kalash_aarti', 'moonlit_jasmine', 'lotus_pond'],
    tones: [
      { outer: ['#7a1240', '#2e0418'], ink: '#7a1240', text: '#4a2434', pillInk: '#5a0c2e', scenes: ['rose_jharokha', 'diya_toran', 'kalash_aarti', 'marigold_arch', 'lotus_pond'] },
      { outer: ['#1a2a60', '#070d2a'], ink: '#1d2d66', text: '#2c3450', pillInk: '#101b48', scenes: ['moonlit_jasmine', 'diya_toran', 'lotus_pond', 'kalash_aarti', 'rose_jharokha'] },
    ],
    states: [],
  },
  {
    id: 'phool',
    frame: 'scene',
    name: { or: 'ଫୁଲ ବଗିଚା', hi: 'फूलों का बाग़', en: 'Flower garden' },
    outer: ['#8c2a5c', '#3a0c28'],
    paper: ['#fffafc', '#fbe6ee'],
    ink: '#8c1f52',
    text: '#5a3346',
    gold: ['#ffe7a6', '#d9a04a', '#a8701c'],
    pill: '#8c1f52',
    pillInk: '#fff4f8',
    outerInk: '#fff4f8',
    scenes: ['parijat_blossom', 'lotus_pond', 'rose_jharokha', 'peacock_garden', 'diya_toran'],
    tones: [
      { outer: ['#0f5c6a', '#04282f'], paper: ['#fafeff', '#dff0f2'], ink: '#0d4f5c', text: '#2c4a50', pill: '#0d4f5c', scenes: ['lotus_pond', 'peacock_garden', 'parijat_blossom', 'moonlit_jasmine', 'diya_toran'] },
      { outer: ['#1d5a2c', '#082a11'], paper: ['#fcfff7', '#e6f1da'], ink: '#1f5229', text: '#35492f', pill: '#1f5229', scenes: ['peacock_garden', 'lotus_pond', 'marigold_arch', 'parijat_blossom', 'diya_toran'] },
    ],
    states: [],
  },
  {
    id: 'photo',
    frame: 'photo',
    name: { or: 'ଆପଣଙ୍କ ଫଟୋ', hi: 'आपकी फ़ोटो', en: 'Your photo' },
    outer: ['#3b0a14', '#1c0308'],
    paper: ['#fff8ec', '#f6e6cf'],
    ink: '#7a0f1f',
    text: '#4a2a1c',
    gold: ['#ffe7a6', '#dfae48', '#a8761c'],
    pill: '#e7c066',
    pillInk: '#3b0a14',
    outerInk: '#fff3d4',
    scenes: ['rose_jharokha', 'diya_toran', 'lotus_pond', 'marigold_arch', 'kalash_aarti'],
    tones: [
      { outer: ['#0f2a22', '#05130f'], ink: '#0f3b2e', text: '#2c3d34', pillInk: '#0a2a20', scenes: ['peacock_garden', 'lotus_pond', 'diya_toran', 'kalash_aarti', 'parijat_blossom'] },
      { outer: ['#1a1f3c', '#090b1a'], ink: '#232b5c', text: '#30344e', pillInk: '#12173a', scenes: ['moonlit_jasmine', 'diya_toran', 'parijat_blossom', 'lotus_pond', 'kalash_aarti'] },
    ],
    states: [],
  },
];

export function lookOf(id: VivahLookId, tone: VivahTone = 0): VivahLook {
  const look = VIVAH_LOOKS.find((l) => l.id === id) || VIVAH_LOOKS[0];
  return tone === 0 ? look : { ...look, ...look.tones[tone - 1] };
}

/** The family's region first, then the rest in their usual order. */
export function looksFor(stateEn: string): VivahLook[] {
  const own = VIVAH_LOOKS.filter((l) => l.states.includes(stateEn));
  return [...own, ...VIVAH_LOOKS.filter((l) => !own.includes(l))];
}

/** Look a new card starts with: the region's own when it has one. */
export const firstLookFor = (stateEn: string): VivahLookId => looksFor(stateEn)[0].id;
