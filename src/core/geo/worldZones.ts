// ============================================================================
//  Time zone (IANA id) of the big cities abroad in the offline catalog.
//  The catalog knows only the winter offset ("London 0", "New York −5"). A birth in summer needs
//  the zone itself, because the clock there runs an hour ahead then: without it the Lagna of a
//  July birth in London would be about 15° wrong. The rules of each zone come from the phone's
//  own time-zone data (see birthTimeZone.ts), nothing is typed in here but the zone names.
// ============================================================================

/** [zone, standard offset, latitude, longitude]; only the zone for a country with a single one. */
type ZoneSpot = [zone: string, offset: number, lat: number, lon: number];

const MANY: Record<string, ZoneSpot[]> = {
  'United States': [
    ['America/New_York', -5, 40.7, -74],
    ['America/Chicago', -6, 41.9, -87.6],
    ['America/Denver', -7, 39.7, -105],
    ['America/Phoenix', -7, 33.4, -112.1],
    ['America/Los_Angeles', -8, 34, -118.2],
  ],
  Canada: [
    ['America/Halifax', -4, 44.6, -63.6],
    ['America/Toronto', -5, 43.7, -79.4],
    ['America/Winnipeg', -6, 49.9, -97.1],
    ['America/Edmonton', -7, 53.5, -113.5],
    ['America/Vancouver', -8, 49.3, -123.1],
  ],
  Australia: [
    ['Australia/Sydney', 10, -33.9, 151.2],
    ['Australia/Melbourne', 10, -37.8, 145],
    ['Australia/Brisbane', 10, -27.5, 153],
    ['Australia/Hobart', 10, -42.9, 147.3],
    ['Australia/Adelaide', 9.5, -34.9, 138.6],
    ['Australia/Perth', 8, -31.95, 115.86],
  ],
  Brazil: [
    ['America/Sao_Paulo', -3, -23.5, -46.6],
    ['America/Bahia', -3, -13, -38.5],
    ['America/Recife', -3, -8, -34.9],
    ['America/Fortaleza', -3, -3.7, -38.5],
    ['America/Belem', -3, -1.4, -48.5],
    ['America/Manaus', -4, -3.1, -60],
  ],
  Mexico: [
    ['America/Mexico_City', -6, 19.4, -99.1],
    ['America/Merida', -6, 21, -89.6],
    ['America/Ciudad_Juarez', -7, 31.7, -106.5],
    ['America/Tijuana', -8, 32.5, -117],
  ],
  Russia: [
    ['Europe/Moscow', 3, 55.75, 37.6],
    ['Asia/Yekaterinburg', 5, 56.8, 60.6],
    ['Asia/Omsk', 6, 55, 73.4],
    ['Asia/Novosibirsk', 7, 55, 82.9],
  ],
  China: [
    ['Asia/Shanghai', 8, 31.2, 121.5],
    ['Asia/Urumqi', 6, 43.8, 87.6],
  ],
  Indonesia: [
    ['Asia/Jakarta', 7, -6.2, 106.8],
    ['Asia/Makassar', 8, -5.1, 119.4],
  ],
  'Democratic Republic of the Congo': [
    ['Africa/Kinshasa', 1, -4.3, 15.3],
    ['Africa/Lubumbashi', 2, -11.7, 27.5],
  ],
};

const ONE: Record<string, string> = {
  Afghanistan: 'Asia/Kabul',
  Algeria: 'Africa/Algiers',
  Angola: 'Africa/Luanda',
  Argentina: 'America/Argentina/Buenos_Aires',
  Austria: 'Europe/Vienna',
  Azerbaijan: 'Asia/Baku',
  Bahamas: 'America/Nassau',
  Bahrain: 'Asia/Bahrain',
  Bangladesh: 'Asia/Dhaka',
  Belarus: 'Europe/Minsk',
  Bhutan: 'Asia/Thimphu',
  Bolivia: 'America/La_Paz',
  'Burkina Faso': 'Africa/Ouagadougou',
  Cambodia: 'Asia/Phnom_Penh',
  Cameroon: 'Africa/Douala',
  'Cayman Islands': 'America/Cayman',
  Chad: 'Africa/Ndjamena',
  Chile: 'America/Santiago',
  Colombia: 'America/Bogota',
  'Costa Rica': 'America/Costa_Rica',
  Cuba: 'America/Havana',
  Denmark: 'Europe/Copenhagen',
  'Dominican Republic': 'America/Santo_Domingo',
  Ecuador: 'America/Guayaquil',
  Egypt: 'Africa/Cairo',
  'El Salvador': 'America/El_Salvador',
  Ethiopia: 'Africa/Addis_Ababa',
  Fiji: 'Pacific/Fiji',
  France: 'Europe/Paris',
  Germany: 'Europe/Berlin',
  Ghana: 'Africa/Accra',
  Guinea: 'Africa/Conakry',
  Haiti: 'America/Port-au-Prince',
  Honduras: 'America/Tegucigalpa',
  'Hong Kong': 'Asia/Hong_Kong',
  Hungary: 'Europe/Budapest',
  Iran: 'Asia/Tehran',
  Iraq: 'Asia/Baghdad',
  Ireland: 'Europe/Dublin',
  Italy: 'Europe/Rome',
  'Ivory Coast': 'Africa/Abidjan',
  Japan: 'Asia/Tokyo',
  Jordan: 'Asia/Amman',
  Kazakhstan: 'Asia/Almaty',
  Kenya: 'Africa/Nairobi',
  Kuwait: 'Asia/Kuwait',
  Lebanon: 'Asia/Beirut',
  Liberia: 'Africa/Monrovia',
  Libya: 'Africa/Tripoli',
  Madagascar: 'Indian/Antananarivo',
  Malaysia: 'Asia/Kuala_Lumpur',
  Mali: 'Africa/Bamako',
  Mauritania: 'Africa/Nouakchott',
  Mauritius: 'Indian/Mauritius',
  Morocco: 'Africa/Casablanca',
  Mozambique: 'Africa/Maputo',
  Myanmar: 'Asia/Yangon',
  Nepal: 'Asia/Kathmandu',
  'New Zealand': 'Pacific/Auckland',
  Niger: 'Africa/Niamey',
  Nigeria: 'Africa/Lagos',
  'North Korea': 'Asia/Pyongyang',
  Norway: 'Europe/Oslo',
  Oman: 'Asia/Muscat',
  Pakistan: 'Asia/Karachi',
  Paraguay: 'America/Asuncion',
  Peru: 'America/Lima',
  Philippines: 'Asia/Manila',
  Poland: 'Europe/Warsaw',
  Qatar: 'Asia/Qatar',
  'Republic of the Congo': 'Africa/Brazzaville',
  Romania: 'Europe/Bucharest',
  'Saudi Arabia': 'Asia/Riyadh',
  Senegal: 'Africa/Dakar',
  Serbia: 'Europe/Belgrade',
  Singapore: 'Asia/Singapore',
  Somalia: 'Africa/Mogadishu',
  'South Africa': 'Africa/Johannesburg',
  'South Korea': 'Asia/Seoul',
  Spain: 'Europe/Madrid',
  'Sri Lanka': 'Asia/Colombo',
  Sudan: 'Africa/Khartoum',
  Sweden: 'Europe/Stockholm',
  Switzerland: 'Europe/Zurich',
  Syria: 'Asia/Damascus',
  Taiwan: 'Asia/Taipei',
  Tanzania: 'Africa/Dar_es_Salaam',
  Thailand: 'Asia/Bangkok',
  'The Netherlands': 'Europe/Amsterdam',
  Togo: 'Africa/Lome',
  Turkey: 'Europe/Istanbul',
  UAE: 'Asia/Dubai',
  Uganda: 'Africa/Kampala',
  Ukraine: 'Europe/Kyiv',
  'United Arab Emirates': 'Asia/Dubai',
  'United Kingdom': 'Europe/London',
  Uruguay: 'America/Montevideo',
  USA: 'America/New_York',
  Uzbekistan: 'Asia/Tashkent',
  Venezuela: 'America/Caracas',
  Vietnam: 'Asia/Ho_Chi_Minh',
  Yemen: 'Asia/Aden',
  Zambia: 'Africa/Lusaka',
  Zimbabwe: 'Africa/Harare',
};

/** IANA zone of a catalog city abroad, or undefined when its country is not known here. */
export function zoneOfWorldCity(country: string, lat: number, lon: number, offset?: number): string | undefined {
  const spots = MANY[country];
  if (!spots) return ONE[country];
  // The nearest spot with the city's own winter offset (Phoenix and Denver share one: the nearer).
  const same = spots.filter((s) => offset == null || s[1] === offset);
  let best: ZoneSpot | undefined;
  let bestD = Infinity;
  for (const s of same.length ? same : spots) {
    const d = (s[2] - lat) ** 2 + ((s[3] - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best?.[0];
}
