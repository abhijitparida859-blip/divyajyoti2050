// The six looks of the wedding card. Each belongs to one of three drawn frames (vivahArt.ts):
// a palace arch with a marigold toran, a light floral frame, or a temple tower with a kolam
// border. A family's own region comes first in the list; every look can be picked anywhere.
// Pictures and borders are drawn by the app; no printer's or other app's design is copied.
import type { VivahLookId } from './vivahInvite';

export type LookFrame = 'jharokha' | 'floral' | 'temple';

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
    states: ['Odisha'],
  },
];

export const lookOf = (id: VivahLookId): VivahLook => VIVAH_LOOKS.find((l) => l.id === id) || VIVAH_LOOKS[0];

/** The family's region first, then the rest in their usual order. */
export function looksFor(stateEn: string): VivahLook[] {
  const own = VIVAH_LOOKS.filter((l) => l.states.includes(stateEn));
  return [...own, ...VIVAH_LOOKS.filter((l) => !own.includes(l))];
}

/** Look a new card starts with: the region's own when it has one. */
export const firstLookFor = (stateEn: string): VivahLookId => looksFor(stateEn)[0].id;
