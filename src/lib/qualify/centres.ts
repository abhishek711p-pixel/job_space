/**
 * Test centres: types and pure helpers. Unit tested. The centres themselves are in
 * the Centre table (lib/services/centres.ts); admins manage them in Admin > Centres.
 */

export type CentreBrandValue = "PW_SKILLS" | "PW_IOI" | "PW_PATHSHALA" | "PW_VIDYAPEETH";

export const CENTRE_BRANDS: CentreBrandValue[] = [
  "PW_SKILLS",
  "PW_IOI",
  "PW_PATHSHALA",
  "PW_VIDYAPEETH",
];

export const CENTRE_BRAND_LABELS: Record<CentreBrandValue, string> = {
  PW_SKILLS: "PW Skills",
  PW_IOI: "PW IOI",
  PW_PATHSHALA: "PW Pathshala",
  PW_VIDYAPEETH: "PW Vidyapeeth",
};

export type Centre = {
  id: string;
  name: string;
  brand: CentreBrandValue;
  address: string;
  city: string;
  state: string;
  pincode: string | null;
  latitude: number;
  longitude: number;
};

export type LatLng = { latitude: number; longitude: number };

/** Opens Google Maps on the centre's exact pin. */
export function mapsUrl(c: LatLng): string {
  return `https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`;
}

/** Straight line distance in km (haversine). Roads are longer; good enough to sort. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "650 m", "3.2 km", "48 km", "1,240 km". */
export function formatKm(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString("en-IN")} km`;
}

/**
 * Nearest first when we know where the learner is. Otherwise their city first,
 * then their state, then A to Z by city and name.
 */
export function sortCentres<T extends Centre>(
  centres: T[],
  from: LatLng | null,
  city?: string | null,
): (T & { km: number | null })[] {
  if (from) {
    return centres
      .map((c) => ({ ...c, km: distanceKm(from, c) }))
      .sort((a, b) => a.km - b.km || a.name.localeCompare(b.name));
  }
  const home = (city ?? "").trim().toLowerCase();
  const homeState =
    centres.find((c) => home && c.city.toLowerCase() === home)?.state.toLowerCase() ?? "";
  const rank = (c: T) =>
    home && c.city.toLowerCase() === home
      ? 0
      : homeState && c.state.toLowerCase() === homeState
        ? 1
        : 2;
  return centres
    .map((c) => ({ ...c, km: null }))
    .sort(
      (a, b) => rank(a) - rank(b) || a.city.localeCompare(b.city) || a.name.localeCompare(b.name),
    );
}

/** Roughly India, including the islands. Catches swapped or mistyped coordinates. */
export function inIndia({ latitude, longitude }: LatLng): boolean {
  return latitude >= 6 && latitude <= 37.5 && longitude >= 68 && longitude <= 97.5;
}

/**
 * Coordinates from a Google Maps link or from "lat, lng" typed by hand. Works with
 * the long links (…/@12.97,77.59,17z, ?q=12.97,77.59, !3d12.97!4d77.59). Short
 * maps.app.goo.gl links don't contain the spot: open them and copy the long link.
 */
export function parseMapsLink(input: string): LatLng | null {
  const text = decodeURIComponent(input.trim());
  const num = String.raw`(-?\d{1,2}(?:\.\d+)?)`;
  const patterns = [
    new RegExp(String.raw`!3d${num}!4d(-?\d{1,3}(?:\.\d+)?)`), // the place itself
    new RegExp(String.raw`[?&](?:q|query|ll|destination)=${num},\s*(-?\d{1,3}(?:\.\d+)?)`),
    new RegExp(String.raw`@${num},(-?\d{1,3}(?:\.\d+)?)`), // where the map was looking
    new RegExp(String.raw`^${num}\s*,\s*(-?\d{1,3}(?:\.\d+)?)$`),
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (!m) continue;
    const point = { latitude: Number(m[1]), longitude: Number(m[2]) };
    if (Number.isFinite(point.latitude) && Number.isFinite(point.longitude)) return point;
  }
  return null;
}

export type CentreInput = Omit<Centre, "id">;

export type CentreCheck =
  | { ok: true; centre: CentreInput }
  | { ok: false; errors: Partial<Record<keyof CentreInput | "location", string>> };

const BRAND_BY_TEXT: Record<string, CentreBrandValue> = Object.fromEntries(
  CENTRE_BRANDS.flatMap((b) => [
    [b.toLowerCase(), b],
    [CENTRE_BRAND_LABELS[b].toLowerCase(), b],
    [CENTRE_BRAND_LABELS[b].toLowerCase().replace(/\s+/g, ""), b],
  ]),
);

/** Reads a brand written as "PW_SKILLS", "PW Skills" or "pwskills". */
export function readBrand(text: string): CentreBrandValue | null {
  const t = text.trim().toLowerCase();
  return BRAND_BY_TEXT[t] ?? BRAND_BY_TEXT[t.replace(/\s+/g, "")] ?? null;
}

/**
 * Checks one centre from the admin form or a CSV row. The location can be given as
 * latitude and longitude, or as a Google Maps link.
 */
export function checkCentre(raw: {
  name?: string;
  brand?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: string | number;
  longitude?: string | number;
  mapsLink?: string;
}): CentreCheck {
  const errors: Partial<Record<keyof CentreInput | "location", string>> = {};
  const name = (raw.name ?? "").trim().replace(/\s+/g, " ");
  const address = (raw.address ?? "").trim().replace(/\s+/g, " ");
  const city = (raw.city ?? "").trim().replace(/\s+/g, " ");
  const state = (raw.state ?? "").trim().replace(/\s+/g, " ");
  const pincode = (raw.pincode ?? "").trim();
  const brand = readBrand(raw.brand ?? "");

  if (name.length < 3 || name.length > 120) errors.name = "Name, 3 to 120 characters.";
  if (!brand) errors.brand = "Pick PW Skills, PW IOI, PW Pathshala or PW Vidyapeeth.";
  if (address.length < 5 || address.length > 300)
    errors.address = "Full address, 5 to 300 characters.";
  if (city.length < 2 || city.length > 60) errors.city = "City is needed.";
  if (state.length < 2 || state.length > 60) errors.state = "State is needed.";
  if (pincode && !/^[1-9]\d{5}$/.test(pincode))
    errors.pincode = "6 digit pincode, or leave it empty.";

  let point: LatLng | null = null;
  const lat = String(raw.latitude ?? "").trim();
  const lng = String(raw.longitude ?? "").trim();
  if (lat || lng) {
    point = { latitude: Number(lat), longitude: Number(lng) };
    if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) point = null;
  } else if (raw.mapsLink?.trim()) {
    point = parseMapsLink(raw.mapsLink);
  }
  if (!point) {
    errors.location = raw.mapsLink?.trim()
      ? "No location in that link. Open it in Google Maps and copy the long link from the address bar."
      : "Paste the Google Maps link, or the latitude and longitude.";
  } else if (!inIndia(point)) {
    errors.location =
      "That spot is outside India. Check the latitude and longitude aren't swapped.";
  }

  if (Object.keys(errors).length > 0 || !brand || !point) return { ok: false, errors };
  return {
    ok: true,
    centre: {
      name,
      brand,
      address,
      city,
      state,
      pincode: pincode || null,
      latitude: Math.round(point.latitude * 1e6) / 1e6,
      longitude: Math.round(point.longitude * 1e6) / 1e6,
    },
  };
}

/** Splits CSV text into rows. Handles quoted fields with commas, quotes and line breaks. */
export function readCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f.trim())) rows.push(row);
  return rows;
}

export const CENTRE_CSV_COLUMNS = [
  "name",
  "brand",
  "address",
  "city",
  "state",
  "pincode",
  "latitude",
  "longitude",
  "maps_link",
] as const;

export const MAX_CENTRE_IMPORT = 2000;

/**
 * Reads a centres CSV (first row is the header; columns in any order, extra ones
 * ignored). Returns the good rows and a list of line numbers with what's wrong.
 */
export function parseCentreCsv(text: string): {
  centres: CentreInput[];
  errors: { line: number; message: string }[];
} {
  const rows = readCsv(text.replace(/^﻿/, ""));
  const errors: { line: number; message: string }[] = [];
  if (rows.length < 2) {
    return {
      centres: [],
      errors: [{ line: 1, message: "Add a header row and at least one centre." }],
    };
  }
  const header = rows[0].map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_"),
  );
  const col = (name: string) => header.indexOf(name);
  const missing = ["name", "brand", "address", "city", "state"].filter((c) => col(c) < 0);
  if (missing.length > 0) {
    return {
      centres: [],
      errors: [{ line: 1, message: `Missing columns: ${missing.join(", ")}.` }],
    };
  }
  if (rows.length - 1 > MAX_CENTRE_IMPORT) {
    return {
      centres: [],
      errors: [
        { line: 1, message: `Up to ${MAX_CENTRE_IMPORT} centres at a time. Split the file.` },
      ],
    };
  }
  const last = header.length - 1;
  const get = (r: string[], name: string) => {
    const i = col(name);
    if (i < 0) return "";
    // A Maps link in the last column often has an unquoted comma (?q=lat,lng).
    if (i === last && r.length > header.length) return r.slice(i).join(",");
    return r[i] ?? "";
  };
  const centres: CentreInput[] = [];
  rows.slice(1).forEach((r, i) => {
    const check = checkCentre({
      name: get(r, "name"),
      brand: get(r, "brand"),
      address: get(r, "address"),
      city: get(r, "city"),
      state: get(r, "state"),
      pincode: get(r, "pincode"),
      latitude: get(r, "latitude"),
      longitude: get(r, "longitude"),
      mapsLink: get(r, "maps_link"),
    });
    if (check.ok) centres.push(check.centre);
    else errors.push({ line: i + 2, message: Object.values(check.errors).join(" ") });
  });
  return { centres, errors };
}
