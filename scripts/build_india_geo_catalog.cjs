/**
 * Build-time Offline Pan-India & Global GeoNames Catalog Compiler
 * Source: GeoNames Open Data (CC BY 4.0) — IN.zip, cities5000.zip, admin1CodesASCII.txt, countryInfo.txt
 *
 * Output: src/core/geo/indiaOfflineCatalog.ts (lazy-loaded code-split ES module)
 * NOTE: Build-time script only — NEVER import from src/.
 */

const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_TS_PATH = path.join(ROOT_DIR, 'src', 'core', 'geo', 'indiaOfflineCatalog.ts');

const CANONICAL_STATE_MAP = new Map([
  ['orissa', 'Odisha'],
  ['odisha', 'Odisha'],
  ['pondicherry', 'Puducherry'],
  ['puducherry', 'Puducherry'],
  ['jammu & kashmir', 'Jammu and Kashmir'],
  ['jammu and kashmir', 'Jammu and Kashmir'],
  ['union territory of jammu and kashmir', 'Jammu and Kashmir'],
  ['ladakh', 'Ladakh'],
  ['union territory of ladakh', 'Ladakh'],
  ['andaman & nicobar islands', 'Andaman and Nicobar Islands'],
  ['andaman and nicobar islands', 'Andaman and Nicobar Islands'],
  ['andaman and nicobar', 'Andaman and Nicobar Islands'],
  ['dadra and nagar haveli', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['daman and diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['dadra & nagar haveli', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['dadra and nagar haveli and daman and diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['the dadra and nagar haveli and daman and diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['nct', 'Delhi'],
  ['nct of delhi', 'Delhi'],
  ['national capital territory of delhi', 'Delhi'],
  ['delhi', 'Delhi'],
  ['laccadives', 'Lakshadweep'],
  ['lakshadweep', 'Lakshadweep'],
  ['uttaranchal', 'Uttarakhand'],
  ['uttarakhand', 'Uttarakhand'],
  ['chattisgarh', 'Chhattisgarh'],
  ['chhattisgarh', 'Chhattisgarh'],
  ['telangana', 'Telangana'],
  ['state of telangana', 'Telangana'],
  ['tamil nadu', 'Tamil Nadu'],
  ['tamilnadu', 'Tamil Nadu'],
]);

const CURATED_WORLD_CITY_NAMES = new Set([
  'london', 'new york', 'new york city', 'san francisco', 'san jose', 'seattle', 'chicago',
  'houston', 'dallas', 'atlanta', 'boston', 'washington', 'los angeles',
  'toronto', 'vancouver', 'brampton', 'calgary', 'montreal', 'ottawa',
  'sydney', 'melbourne', 'brisbane', 'perth', 'adelaide', 'auckland', 'wellington',
  'singapore', 'dubai', 'abu dhabi', 'sharjah', 'doha', 'riyadh', 'jeddah', 'muscat',
  'kuwait city', 'manama', 'kathmandu', 'pokhara', 'biratnagar', 'colombo', 'kandy',
  'dhaka', 'chittagong', 'thimphu', 'kuala lumpur', 'george town', 'bangkok',
  'tokyo', 'osaka', 'seoul', 'hong kong', 'berlin', 'munich', 'frankfurt', 'paris',
  'amsterdam', 'zurich', 'geneva', 'dublin', 'rome', 'milan', 'madrid', 'stockholm',
  'oslo', 'copenhagen', 'johannesburg', 'cape town', 'nairobi', 'port louis', 'suva',
]);

function normalizeStateName(raw) {
  const cleaned = String(raw || '').replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const mapped = CANONICAL_STATE_MAP.get(cleaned.toLowerCase());
  return mapped || cleaned;
}

function sanitizeField(raw) {
  return String(raw || '')
    .replace(/[|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanPostOfficeName(raw) {
  let s = sanitizeField(raw).replace(/,/g, ' ');
  s = s.replace(/\s*\((?:S\.?O\.?|B\.?O\.?|H\.?O\.?|G\.?P\.?O\.?)\)\s*$/i, '');
  s = s.replace(/\s+(?:E\.?D\.?S\.?O\.?|G\.?P\.?O\.?|M\.?D\.?G\.?|S\.?O\.?|B\.?O\.?|H\.?O\.?)\s*$/i, '');
  return s.replace(/\s+/g, ' ').trim();
}

function escapeTemplateLiteral(str) {
  return str.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
}

function downloadFile(url, dest, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirectsLeft <= 0) return reject(new Error(`Too many redirects for ${url}`));
        const nextUrl = new URL(res.headers.location, url).toString();
        return downloadFile(nextUrl, dest, redirectsLeft - 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      const out = fs.createWriteStream(dest);
      res.pipe(out);
      out.on('finish', () => out.close(resolve));
      out.on('error', reject);
    });
    req.on('error', reject);
  });
}

function getStandardUtcOffsetHours(ianaTz, lon) {
  if (ianaTz) {
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: ianaTz,
        timeZoneName: 'shortOffset',
      });
      const parseAt = (iso) => {
        const parts = fmt.formatToParts(new Date(iso));
        const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value || '';
        if (tzPart === 'GMT' || tzPart === 'UTC') return 0;
        const m = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
        if (!m) return null;
        const sign = m[1] === '-' ? -1 : 1;
        const hrs = parseInt(m[2], 10);
        const mins = m[3] ? parseInt(m[3], 10) : 0;
        return +(sign * (hrs + mins / 60)).toFixed(2);
      };
      const jan = parseAt('2026-01-15T12:00:00Z');
      const jul = parseAt('2026-07-15T12:00:00Z');
      if (jan !== null && jul !== null) return Math.min(jan, jul);
      if (jan !== null) return jan;
      if (jul !== null) return jul;
    } catch {
      /* fallback below */
    }
  }
  return Math.round(lon / 15);
}

function haversineSqApprox(lat1, lon1, lat2, lon2) {
  const dLat = lat1 - lat2;
  const dLon = (lon1 - lon2) * Math.cos(((lat1 + lat2) * Math.PI) / 360);
  return dLat * dLat + dLon * dLon;
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dj_geonames_build_'));
  try {
    console.log('Downloading GeoNames datasets into temp:', tmpDir);
    await Promise.all([
      downloadFile('https://download.geonames.org/export/zip/IN.zip', path.join(tmpDir, 'IN.zip')),
      downloadFile('https://download.geonames.org/export/dump/cities5000.zip', path.join(tmpDir, 'cities5000.zip')),
      downloadFile('https://download.geonames.org/export/dump/admin1CodesASCII.txt', path.join(tmpDir, 'admin1CodesASCII.txt')),
      downloadFile('https://download.geonames.org/export/dump/countryInfo.txt', path.join(tmpDir, 'countryInfo.txt')),
    ]);

    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Expand-Archive -Path '${path.join(tmpDir, 'IN.zip')}' -DestinationPath '${tmpDir}' -Force; ` +
          `Expand-Archive -Path '${path.join(tmpDir, 'cities5000.zip')}' -DestinationPath '${tmpDir}' -Force`,
      ],
      { stdio: 'pipe' }
    );

    // 1. Parse IN.txt
    const inRaw = fs.readFileSync(path.join(tmpDir, 'IN.txt'), 'utf8');
    const inLines = inRaw.split(/\r?\n/).filter(Boolean);

    const pinGroups = new Map();
    const stateSet = new Set();
    const districtSet = new Set();
    const distAcc = new Map(); // `${state}||${dist}` -> { state, dist, latSum, lonSum, count }
    let totalPostOffices = 0;

    for (const line of inLines) {
      const p = line.split('\t');
      const pin = sanitizeField(p[1]);
      const rawPlace = sanitizeField(p[2]);
      let state = normalizeStateName(p[3]);
      const dist = sanitizeField(p[5]);
      const sub = sanitizeField(p[7]);
      const lat = Number.parseFloat(p[9]);
      const lon = Number.parseFloat(p[10]);

      if (!/^\d{6}$/.test(pin) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      if (lat < 6.0 || lat > 37.5 || lon < 68.0 || lon > 97.5) continue;

      if (pin.startsWith('194') || /^(leh|kargil)$/i.test(dist)) {
        state = 'Ladakh';
      }
      if (!state) continue;

      totalPostOffices++;
      stateSet.add(state);
      if (dist) {
        districtSet.add(dist);
        const dk = `${state}||${dist}`;
        const acc = distAcc.get(dk) || { state, dist, latSum: 0, lonSum: 0, count: 0 };
        acc.latSum += lat;
        acc.lonSum += lon;
        acc.count += 1;
        distAcc.set(dk, acc);
      }

      if (!pinGroups.has(pin)) {
        pinGroups.set(pin, {
          pin,
          rawPlaces: [],
          state,
          dist,
          sub,
          latSum: 0,
          lonSum: 0,
          count: 0,
        });
      }
      const g = pinGroups.get(pin);
      g.rawPlaces.push(rawPlace);
      g.latSum += lat;
      g.lonSum += lon;
      g.count += 1;
      if (!g.dist && dist) g.dist = dist;
      if (!g.sub && sub) g.sub = sub;
    }

    // Parse admin1CodesASCII.txt & countryInfo.txt
    const admin1Map = new Map();
    const admin1Lines = fs.readFileSync(path.join(tmpDir, 'admin1CodesASCII.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
    for (const line of admin1Lines) {
      const p = line.split('\t');
      if (p[0] && p[0].startsWith('IN.')) {
        const st = normalizeStateName(p[2] || p[1]);
        if (st) {
          admin1Map.set(p[0], st);
          stateSet.add(st);
        }
      }
    }

    const countryMap = new Map();
    const countryLines = fs.readFileSync(path.join(tmpDir, 'countryInfo.txt'), 'utf8').split(/\r?\n/);
    for (const line of countryLines) {
      if (!line || line.startsWith('#')) continue;
      const p = line.split('\t');
      const iso = sanitizeField(p[0]);
      const cname = sanitizeField(p[4]);
      if (iso && cname) countryMap.set(iso, cname);
    }

    // Ensure Ladakh + Dadra/UTs are present
    const stateArr = Array.from(stateSet).sort((a, b) => a.localeCompare(b));
    const stateIdxMap = new Map(stateArr.map((s, i) => [s, i]));

    // Parse cities5000.txt first to see if Leh / Kargil need adding to distAcc
    const cityLines = fs.readFileSync(path.join(tmpDir, 'cities5000.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
    const indiaCities = [];
    const worldCandidates = [];

    for (const line of cityLines) {
      const p = line.split('\t');
      const nameRaw = sanitizeField(p[1]);
      const asciiRaw = sanitizeField(p[2]);
      const name = asciiRaw || nameRaw;
      const lat = Number.parseFloat(p[4]);
      const lon = Number.parseFloat(p[5]);
      const cc = sanitizeField(p[8]);
      const admin1 = sanitizeField(p[10]);
      const pop = Number.parseInt(p[14] || '0', 10) || 0;
      const tzName = sanitizeField(p[17]);

      if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;

      if (cc === 'IN') {
        if (lat < 6.0 || lat > 37.5 || lon < 68.0 || lon > 97.5) continue;
        let state = admin1Map.get(`IN.${admin1}`) || '';
        if (state === 'Jammu and Kashmir' && /^(leh|kargil|diskit)$/i.test(name)) {
          state = 'Ladakh';
        }
        if (!state || !stateIdxMap.has(state)) {
          // Fallback nearest district centroid
          let bestSt = 'Odisha';
          let bestSq = Infinity;
          for (const d of distAcc.values()) {
            const dLat = d.latSum / d.count;
            const dLon = d.lonSum / d.count;
            const sq = haversineSqApprox(lat, lon, dLat, dLon);
            if (sq < bestSq) {
              bestSq = sq;
              bestSt = d.state;
            }
          }
          state = bestSt;
        }
        if (state === 'Ladakh' && (/^leh$/i.test(name) || /^kargil$/i.test(name))) {
          const distName = /^leh$/i.test(name) ? 'Leh' : 'Kargil';
          districtSet.add(distName);
          const dk = `Ladakh||${distName}`;
          if (!distAcc.has(dk)) {
            distAcc.set(dk, { state: 'Ladakh', dist: distName, latSum: lat, lonSum: lon, count: 1 });
          }
        }
        indiaCities.push({
          name,
          stateIdx: stateIdxMap.get(state),
          lat: +lat.toFixed(4),
          lon: +lon.toFixed(4),
          pop,
        });
      } else {
        const lowerName = name.toLowerCase();
        if (pop >= 750000 || CURATED_WORLD_CITY_NAMES.has(lowerName)) {
          const country = countryMap.get(cc) || cc;
          const tzOffset = getStandardUtcOffsetHours(tzName, lon);
          worldCandidates.push({
            name,
            country,
            lat: +lat.toFixed(4),
            lon: +lon.toFixed(4),
            tz: tzOffset,
            pop,
            isCurated: CURATED_WORLD_CITY_NAMES.has(lowerName),
          });
        }
      }
    }

    // Build district index table
    const distArr = Array.from(districtSet).sort((a, b) => a.localeCompare(b));
    const distIdxMap = new Map(distArr.map((d, i) => [d, i]));

    // Build compact GEO_DIST_COORDS sorted by state then district
    const distCoordRows = Array.from(distAcc.values())
      .map((acc) => ({
        sIdx: stateIdxMap.get(acc.state),
        dIdx: distIdxMap.get(acc.dist),
        lat: +(acc.latSum / acc.count).toFixed(4),
        lon: +(acc.lonSum / acc.count).toFixed(4),
      }))
      .filter((r) => r.sIdx !== undefined && r.dIdx !== undefined)
      .sort((a, b) => (a.sIdx - b.sIdx) || distArr[a.dIdx].localeCompare(distArr[b.dIdx]))
      .map((r) => `${r.sIdx}|${r.dIdx}|${r.lat}|${r.lon}`);

    // Deduplicate & sort India Cities
    indiaCities.sort((a, b) => b.pop - a.pop);
    const seenInCity = new Set();
    const indiaCityLines = [];
    for (const c of indiaCities) {
      const k = `${c.name.toLowerCase()}|${c.stateIdx}`;
      if (seenInCity.has(k)) continue;
      seenInCity.add(k);
      indiaCityLines.push(`${c.name}|${c.stateIdx}|${c.lat}|${c.lon}|${c.pop}`);
    }

    // Deduplicate & cap World Cities (~500 max, keeping all curated NRI cities + highest pop metros)
    worldCandidates.sort((a, b) => {
      if (a.isCurated !== b.isCurated) return a.isCurated ? -1 : 1;
      return b.pop - a.pop;
    });
    const seenWorld = new Set();
    const worldCityLines = [];
    for (const w of worldCandidates) {
      const k = `${w.name.toLowerCase()}|${w.country.toLowerCase()}`;
      if (seenWorld.has(k)) continue;
      seenWorld.add(k);
      worldCityLines.push(`${w.name}|${w.country}|${w.lat}|${w.lon}|${w.tz}`);
      if (worldCityLines.length >= 500) break;
    }

    // Build compact GEO_INDIA_PINS
    const sortedPins = Array.from(pinGroups.values()).sort((a, b) => a.pin.localeCompare(b.pin));
    const pinLines = [];
    for (const g of sortedPins) {
      const lat = +(g.latSum / g.count).toFixed(4);
      const lon = +(g.lonSum / g.count).toFixed(4);
      const distLow = (g.dist || '').toLowerCase();
      const subLow = (g.sub || '').toLowerCase();

      // Choose canonical primary place name
      const preferredRaw =
        g.rawPlaces.find((n) => /\b(?:G\.?P\.?O|H\.?O)\b/i.test(n)) ||
        g.rawPlaces.find((n) => {
          const cl = cleanPostOfficeName(n).toLowerCase();
          return (subLow && cl === subLow) || (distLow && cl === distLow);
        }) ||
        g.rawPlaces.find((n) => /\bS\.?O\b/i.test(n)) ||
        g.rawPlaces[0];

      const mainName = cleanPostOfficeName(preferredRaw) || cleanPostOfficeName(g.rawPlaces[0]) || g.pin;
      const seenAliasLow = new Set([mainName.toLowerCase()]);
      const aliases = [];
      for (const rp of g.rawPlaces) {
        const cn = cleanPostOfficeName(rp);
        if (!cn) continue;
        const low = cn.toLowerCase();
        if (seenAliasLow.has(low)) continue;
        seenAliasLow.add(low);
        aliases.push(cn);
      }

      const dIdx = g.dist && distIdxMap.has(g.dist) ? distIdxMap.get(g.dist) : -1;
      const sIdx = stateIdxMap.get(g.state);
      const base = `${g.pin}|${mainName}|${dIdx}|${sIdx}|${lat}|${lon}`;
      pinLines.push(aliases.length > 0 ? `${base}|${aliases.join(',')}` : base);
    }

    const meta = {
      totalPins: pinLines.length,
      totalPostOffices,
      totalIndiaCities: indiaCityLines.length,
      totalDistricts: distCoordRows.length,
      totalStates: stateArr.length,
      totalWorldCities: worldCityLines.length,
      source: 'GeoNames (CC BY 4.0)',
    };

    const tsContent = `/* eslint-disable */
/**
 * AUTO-GENERATED BY scripts/build_india_geo_catalog.cjs — DO NOT EDIT MANUALLY.
 * Source: GeoNames Open Data (CC BY 4.0)
 * Coverage: All India States & UTs (${meta.totalStates}), Districts (${meta.totalDistricts}),
 * PIN Codes (${meta.totalPins}), Post Offices/Localities (${meta.totalPostOffices}),
 * Indian Cities/Towns (${meta.totalIndiaCities}), World Cities (${meta.totalWorldCities}).
 */

export const GEO_CATALOG_META = ${JSON.stringify(meta, null, 2)} as const;

export const GEO_STATES: readonly string[] = ${JSON.stringify(stateArr)};

export const GEO_DISTRICTS: readonly string[] = ${JSON.stringify(distArr)};

/** Format per line: stateIdx|distIdx|lat|lon */
export const GEO_DIST_COORDS: string = \`${escapeTemplateLiteral(distCoordRows.join('\n'))}\`;

/** Format per line: name|stateIdx|lat|lon|pop */
export const GEO_INDIA_CITIES: string = \`${escapeTemplateLiteral(indiaCityLines.join('\n'))}\`;

/** Format per line: pin|mainName|distIdx|stateIdx|lat|lon|commaSeparatedAliases */
export const GEO_INDIA_PINS: string = \`${escapeTemplateLiteral(pinLines.join('\n'))}\`;

/** Format per line: name|country|lat|lon|tzHours */
export const GEO_WORLD_CITIES: string = \`${escapeTemplateLiteral(worldCityLines.join('\n'))}\`;
`;

    fs.mkdirSync(path.dirname(OUTPUT_TS_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_TS_PATH, tsContent, 'utf8');
    const sizeKB = Math.round(fs.statSync(OUTPUT_TS_PATH).size / 1024);
    console.log('Generated:', OUTPUT_TS_PATH);
    console.log('Meta:', meta, 'FileSizeKB:', sizeKB);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
