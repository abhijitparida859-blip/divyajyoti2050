// What stands under the live sky in each state: its shrine (a cut-out of the app's own 3D picture, or a
// drawing from landmarks.ts), the land behind it, the trees beside it and what lies in front.
// The shrine is the same one that stateSacredShrines.ts names for the state.
import type { LandmarkId } from './landmarks';

export type Hills = 'shore' | 'soft' | 'ghats' | 'snow' | 'dunes' | 'rocks';
export type Tree = 'palm' | 'deodar' | 'round' | 'bamboo' | 'none';
export type Front = 'water' | 'meadow';

export interface StateLook {
  /** File in public/textures/skyline/, or a drawing of the app. */
  art: { picture: string } | { drawing: LandmarkId };
  hills: Hills;
  tree: Tree;
  front: Front;
}

const pic = (slug: string) => ({ picture: `/textures/skyline/${slug}.webp` });
const own = (id: LandmarkId) => ({ drawing: id });

export const STATE_LOOKS: Record<string, StateLook> = {
  Odisha: { art: pic('odisha'), hills: 'shore', tree: 'palm', front: 'water' },
  'Andhra Pradesh': { art: pic('andhra_pradesh'), hills: 'soft', tree: 'palm', front: 'water' },
  'Arunachal Pradesh': { art: own('gompa'), hills: 'snow', tree: 'deodar', front: 'meadow' },
  Assam: { art: own('kamakhya'), hills: 'soft', tree: 'bamboo', front: 'water' },
  Bihar: { art: pic('bihar'), hills: 'shore', tree: 'round', front: 'water' },
  Chandigarh: { art: pic('chandigarh'), hills: 'soft', tree: 'round', front: 'meadow' },
  Chhattisgarh: { art: own('bhoramdeo'), hills: 'soft', tree: 'round', front: 'water' },
  'Dadra and Nagar Haveli and Daman and Diu': { art: own('shore'), hills: 'shore', tree: 'palm', front: 'water' },
  Delhi: { art: own('akshardham'), hills: 'shore', tree: 'round', front: 'water' },
  Goa: { art: own('mangueshi'), hills: 'ghats', tree: 'palm', front: 'water' },
  Gujarat: { art: pic('gujarat'), hills: 'shore', tree: 'palm', front: 'water' },
  Haryana: { art: own('sarovar'), hills: 'shore', tree: 'round', front: 'water' },
  'Himachal Pradesh': { art: own('pagoda'), hills: 'snow', tree: 'deodar', front: 'meadow' },
  'Jammu and Kashmir': { art: own('shankaracharya'), hills: 'snow', tree: 'deodar', front: 'water' },
  Jharkhand: { art: own('baidyanath'), hills: 'soft', tree: 'round', front: 'water' },
  Karnataka: { art: pic('karnataka'), hills: 'rocks', tree: 'palm', front: 'water' },
  Kerala: { art: own('padmanabha'), hills: 'ghats', tree: 'palm', front: 'water' },
  Ladakh: { art: own('gompa'), hills: 'snow', tree: 'none', front: 'water' },
  Lakshadweep: { art: own('lighthouse'), hills: 'shore', tree: 'palm', front: 'water' },
  'Madhya Pradesh': { art: own('mahakal'), hills: 'soft', tree: 'round', front: 'water' },
  Maharashtra: { art: pic('maharashtra'), hills: 'ghats', tree: 'round', front: 'water' },
  Manipur: { art: own('govindajee'), hills: 'soft', tree: 'bamboo', front: 'water' },
  Meghalaya: { art: pic('meghalaya'), hills: 'soft', tree: 'bamboo', front: 'meadow' },
  Mizoram: { art: pic('mizoram'), hills: 'soft', tree: 'bamboo', front: 'meadow' },
  Nagaland: { art: own('kachari'), hills: 'soft', tree: 'bamboo', front: 'meadow' },
  Puducherry: { art: own('matrimandir'), hills: 'shore', tree: 'palm', front: 'meadow' },
  Punjab: { art: pic('punjab'), hills: 'shore', tree: 'none', front: 'water' },
  Rajasthan: { art: pic('rajasthan'), hills: 'dunes', tree: 'none', front: 'water' },
  Sikkim: { art: own('gompa'), hills: 'snow', tree: 'deodar', front: 'meadow' },
  'Tamil Nadu': { art: pic('tamil_nadu'), hills: 'soft', tree: 'palm', front: 'water' },
  Telangana: { art: own('marble'), hills: 'rocks', tree: 'round', front: 'water' },
  Tripura: { art: own('matabari'), hills: 'soft', tree: 'bamboo', front: 'water' },
  'Uttar Pradesh': { art: pic('uttar_pradesh'), hills: 'shore', tree: 'none', front: 'water' },
  Uttarakhand: { art: pic('uttarakhand'), hills: 'snow', tree: 'deodar', front: 'water' },
  'West Bengal': { art: own('navaratna'), hills: 'shore', tree: 'palm', front: 'water' },
  'Andaman and Nicobar Islands': { art: own('shore'), hills: 'soft', tree: 'palm', front: 'water' },
};

export function stateLook(stateEn: string | undefined): StateLook {
  return STATE_LOOKS[stateEn || ''] || STATE_LOOKS['Uttar Pradesh'];
}

/** How the page is dressed on a festival day, from the engine's English festival names. */
export type FestivalDress = 'diwali' | 'lamps' | 'holi' | 'ratha' | 'kites' | 'flowers';

const DRESS: ReadonlyArray<[RegExp, FestivalDress]> = [
  [/diwali|deepavali|deepawali|dipavali|kali puja|choti diwali/i, 'diwali'],
  [/dev deep|deepam|kartika? purnima|boita|dhanteras|dhantrayodashi/i, 'lamps'],
  [/\bholi\b|dola purnima|dol purnima|dol jatra|dhulandi|holika|rangwali/i, 'holi'],
  [/rath(a)? (yatra|jatra)|bahuda/i, 'ratha'],
  [/makar|uttarayan|pongal|kanuma/i, 'kites'],
];
/** Days that come every month: they are named on the page, but the picture is not dressed for them. */
const MONTHLY = /ekadashi|pradosh|sankashti|chaturthi vrat|amavasya|purnima|masik|sankranti/i;

export function festivalDress(namesEn: readonly string[]): FestivalDress | null {
  for (const [re, dress] of DRESS) if (namesEn.some((n) => re.test(n))) return dress;
  return namesEn.some((n) => !MONTHLY.test(n)) ? 'flowers' : null;
}
