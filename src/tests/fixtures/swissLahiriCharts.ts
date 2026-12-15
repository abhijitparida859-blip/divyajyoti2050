// Reference: Swiss Ephemeris 2.10 (pyswisseph, Moshier), Lahiri ayanamsa, mean node. Test data only.
export const SWISS_LAHIRI_CHARTS = [
 {
  "id": "kalam",
  "iso": "1931-10-15T01:15:00",
  "tz": 5.5,
  "lat": 9.2876,
  "lon": 79.3129,
  "asc": 105.6876,
  "planets": {
   "Surya": 177.5941,
   "Chandra": 223.031,
   "Mangala": 205.9395,
   "Budha": 174.8195,
   "Guru": 115.1304,
   "Shukra": 187.3048,
   "Shani": 264.1766,
   "Rahu": 341.5201
  }
 },
 {
  "id": "bbsr1990",
  "iso": "1990-05-17T07:45:00",
  "tz": 5.5,
  "lat": 20.2961,
  "lon": 85.8245,
  "asc": 69.3152,
  "planets": {
   "Surya": 32.2065,
   "Chandra": 293.4686,
   "Mangala": 325.7912,
   "Budha": 14.191,
   "Guru": 76.1189,
   "Shukra": 350.9124,
   "Shani": 271.4946,
   "Rahu": 287.5289
  }
 },
 {
  "id": "delhi2000",
  "iso": "2000-01-01T00:10:00",
  "tz": 5.5,
  "lat": 28.6139,
  "lon": 77.209,
  "asc": 162.2748,
  "planets": {
   "Surya": 255.7795,
   "Chandra": 190.7461,
   "Mangala": 303.5499,
   "Budha": 246.9135,
   "Guru": 1.3713,
   "Shukra": 216.8397,
   "Shani": 16.5573,
   "Rahu": 101.2257
  }
 },
 {
  "id": "mumbai1975",
  "iso": "1975-11-23T16:20:00",
  "tz": 5.5,
  "lat": 19.076,
  "lon": 72.8777,
  "asc": 10.4085,
  "planets": {
   "Surya": 216.9949,
   "Chandra": 90.8747,
   "Mangala": 67.0712,
   "Budha": 213.9084,
   "Guru": 351.7278,
   "Shukra": 171.2135,
   "Shani": 99.3826,
   "Rahu": 207.7848
  }
 },
 {
  "id": "kolkata1905",
  "iso": "1905-03-08T21:30:00",
  "tz": 5.5,
  "lat": 22.5726,
  "lon": 88.3639,
  "asc": 197.5972,
  "planets": {
   "Surya": 324.8964,
   "Chandra": 351.3548,
   "Mangala": 209.1245,
   "Budha": 323.4865,
   "Guru": 7.6535,
   "Shukra": 9.404,
   "Shani": 303.7688,
   "Rahu": 136.3995
  }
 },
 {
  "id": "chennai2120",
  "iso": "2120-08-30T05:05:00",
  "tz": 5.5,
  "lat": 13.0827,
  "lon": 80.2707,
  "asc": 117.8181,
  "planets": {
   "Surya": 131.359,
   "Chandra": 196.2508,
   "Mangala": 72.0344,
   "Budha": 156.5323,
   "Guru": 85.6637,
   "Shukra": 161.3429,
   "Shani": 66.4561,
   "Rahu": 285.8065
  }
 },
 {
  "id": "newyork1985",
  "iso": "1985-07-04T14:30:00",
  "tz": -4,
  "lat": 40.7128,
  "lon": -74.006,
  "asc": 184.9619,
  "planets": {
   "Surya": 79.0527,
   "Chandra": 288.1731,
   "Mangala": 83.081,
   "Budha": 103.608,
   "Guru": 291.9357,
   "Shukra": 34.6786,
   "Shani": 208.17,
   "Rahu": 21.7128
  }
 },
 {
  "id": "london2010",
  "iso": "2010-12-21T09:00:00",
  "tz": 0,
  "lat": 51.5074,
  "lon": -0.1278,
  "asc": 257.5321,
  "planets": {
   "Surya": 245.3639,
   "Chandra": 65.7747,
   "Mangala": 256.174,
   "Budha": 242.2148,
   "Guru": 331.2609,
   "Shukra": 199.921,
   "Shani": 172.0839,
   "Rahu": 248.8551
  }
 },
 {
  "id": "sydney1995",
  "iso": "1995-02-10T22:40:00",
  "tz": 11,
  "lat": -33.8688,
  "lon": 151.2093,
  "asc": 180.7761,
  "planets": {
   "Surya": 297.4746,
   "Chandra": 59.3913,
   "Mangala": 119.7586,
   "Budha": 283.921,
   "Guru": 227.9344,
   "Shukra": 252.5728,
   "Shani": 318.365,
   "Rahu": 195.8319
  }
 },
 {
  "id": "noon_unknown",
  "iso": "1988-09-09T12:00:00",
  "tz": 5.5,
  "lat": 26.8467,
  "lon": 80.9462,
  "asc": 223.5679,
  "planets": {
   "Surya": 143.093,
   "Chandra": 122.2201,
   "Mangala": 346.4639,
   "Budha": 168.8398,
   "Guru": 42.0424,
   "Shukra": 98.1932,
   "Shani": 242.3077,
   "Rahu": 320.1096
  }
 }
] as const;
