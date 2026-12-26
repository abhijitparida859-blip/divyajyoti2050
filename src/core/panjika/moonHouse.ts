/**
 * Chandra Bala: the Moon counted from the own birth sign (1 = the same sign). Common almanac rule: 1, 3, 6, 7,
 * 10, 11 are good; 4, 8, 12 are left out for beginnings; 2, 5, 9 are middling, and good in the bright half
 * (Dharmasindhu, chapter 3: "shuklapakshe shashi shreshtho dvi-panchama-navameshv api"). The daily Rashifal
 * (HOUSE_PROFILES) says the same of every house; moonHouse.test.ts keeps the two together.
 */
export type Fit = 'good' | 'middling' | 'bad';
export function moonHouseFit(house: number, brightHalf: boolean): Fit {
  if (house === 4 || house === 8 || house === 12) return 'bad';
  if (house === 2 || house === 5 || house === 9) return brightHalf ? 'good' : 'middling';
  return 'good';
}

/** Tara Bala, 1 = Janma ... 9 = Parama Mitra: Vipat, Pratyari and Vadha are left out, Janma is mixed. */
export function taraFit(tara: number): Fit {
  return tara === 3 || tara === 5 || tara === 7 ? 'bad' : tara === 1 ? 'middling' : 'good';
}
