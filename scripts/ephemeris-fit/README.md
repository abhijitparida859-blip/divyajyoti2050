# Planet pulls

How `src/core/astronomy/planetPulls.ts` was made (23 December 2026). Needs Python with `pyswisseph` and `numpy`; nothing here is part of the app.

1. `python inner_planets_and_earth.py mercury 0.03` (also `venus`, `mars`, `earth`) fits what the Kepler orbit of `ephemeris.ts` leaves out against the Swiss Ephemeris, 1899 to 2151, and writes `fit_<name>.json`.
2. `python jupiter_saturn.py jupiter 0.03` (also `saturn`) does the same for the two big planets. It reads `js.json`: rows of `[jd, x, y, z of Jupiter, x, y, z of Saturn]` as the app's own orbit gives them before the pulls.
3. `python write_planet_pulls.py` writes the TypeScript file.

Checked afterwards with `ephemerisJpl.test.ts` (NASA JPL Horizons) and `sunAccuracy.test.ts` (Swiss Ephemeris, other days than the fit).
