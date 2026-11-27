export interface OfficialDistrictEntry {
  en: string;
  hi: string;
  or: string;
  lat: number;
  lon: number;
  /** Legacy, postal, or GeoNames spelling aliases that resolve to this canonical district (case-insensitive) */
  aliases?: readonly string[];
}

export type OfficialStateDistrictMap = Record<string, readonly OfficialDistrictEntry[]>;
