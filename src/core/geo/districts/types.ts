export interface OfficialDistrictEntry {
  en: string;
  hi: string;
  or: string;
  lat: number;
  lon: number;
  /** Set when lat / lon are the headquarters town: the town, and the middle of the district's area. */
  hq?: string;
  midLat?: number;
  midLon?: number;
  /** Legacy, postal, or GeoNames spelling aliases that resolve to this canonical district (case-insensitive) */
  aliases?: readonly string[];
}

export type OfficialStateDistrictMap = Record<string, readonly OfficialDistrictEntry[]>;
