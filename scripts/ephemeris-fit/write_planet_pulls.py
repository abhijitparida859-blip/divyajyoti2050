import json
P=''
o=['''/**
 * Small pulls of the other planets that the Kepler orbits of `ephemeris.ts` leave out, for the heliocentric longitude,
 * latitude (arcseconds) and distance (arcseconds of an au; 206265 = 1 au) of a planet, J2000 ecliptic, and for the
 * distance of the Earth from the Sun. Each term: [power of T, frequency in rad per Julian century, cos, sin].
 * The frequencies are sums of the planets' mean motions, the amounts a least-squares fit to Swiss Ephemeris
 * (Moshier, JPL DE404) 1899-2151, made with `scripts/ephemeris-fit`; never edit a number by hand.
 * Before, Shukra (Venus) changed its Rashi up to 68 minutes away from the true moment, Mangala up to hours.
 * Checked against NASA/JPL Horizons DE441 in `ephemerisJpl.test.ts`.
 */
export type PullTerm = readonly [number, number, number, number];
export interface PullSeries {
  /** c0 + c1 T + c2 T^2 */
  poly: readonly [number, number, number];
  terms: readonly PullTerm[];
}

export function sumPulls(series: PullSeries, T: number): number {
  let sum = series.poly[0] + series.poly[1] * T + series.poly[2] * T * T;
  for (const [power, w, c, s] of series.terms) {
    const arg = w * T;
    sum += (power ? T : 1) * (c * Math.cos(arg) + s * Math.sin(arg));
  }
  return sum;
}

export interface PlanetPulls {
  lon: PullSeries;
  lat: PullSeries;
  r: PullSeries;
}
''']
def ser(d,sc=1):
    t=['    ['+', '.join(('%g'%(round(x*sc,2)+0) if i>1 else '%g'%x if i==0 else repr(x)) for i,x in enumerate(q))+'],' for q in d['terms']]
    rows=[]; line='   '
    for q in t:
        q=' '+q.strip()
        if len(line)+len(q)>118: rows.append(line); line='   '
        line+=q
    rows.append(line)
    p=', '.join('%g'%(round(x*sc,2)+0) for x in d['poly'])
    return '{\n    poly: [%s],\n    terms: [\n  %s\n    ],\n  }'%(p,'\n  '.join(rows))
for n,N in (('mercury','MERCURY'),('venus','VENUS'),('mars','MARS'),('jupiter','JUPITER'),('saturn','SATURN')):
    d=json.load(open(P+f'fit_{n}.json')); sc={'jupiter':5.2,'saturn':9.5}.get(n,1)
    o.append(f"export const {N}_PULLS: PlanetPulls = {{\n  lon: {ser(d['lon'])},\n  lat: {ser(d['lat'])},\n  r: {ser(d['r'],sc)},\n}};\n")
o.append("/** Distance of the Earth from the Sun, on top of 1.000001018 (1 - e cos M). */\nexport const EARTH_DISTANCE_PULLS: PullSeries = "+ser(json.load(open(P+'fit_earth.json'))['r']).replace('\n  ','\n')+';\n')
open('../../src/core/astronomy/planetPulls.ts','w').write('\n'.join(o))
