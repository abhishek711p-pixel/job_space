/** Cities listed by name in the location menu. Every other city falls under "Other". */
export const MAJOR_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Gurugram",
  "Noida",
  "Pune",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
] as const;

export const OTHER_CITY = "Other";

const MAJOR = new Set(MAJOR_CITIES.map((c) => c.toLowerCase()));

export function isMajorCity(city: string): boolean {
  return MAJOR.has(city.trim().toLowerCase());
}

type Option = { value: string; label: string };

/**
 * The location menu: all cities, remote, the major cities that have jobs, then
 * "Other cities" for the rest. A city typed elsewhere keeps its own row.
 */
export function locationMenu(cities: string[], current = ""): Option[] {
  const present = new Set(cities.map((c) => c.toLowerCase()));
  const majors = MAJOR_CITIES.filter((c) => present.has(c.toLowerCase()));
  const hasOther = cities.some((c) => !isMajorCity(c));
  const custom =
    current &&
    current !== "Remote" &&
    current !== OTHER_CITY &&
    !majors.some((c) => c.toLowerCase() === current.toLowerCase())
      ? [{ value: current, label: current }]
      : [];
  return [
    { value: "", label: "All cities" },
    { value: "Remote", label: "Remote" },
    ...custom,
    ...majors.map((c) => ({ value: c, label: c })),
    ...(hasOther || current === OTHER_CITY ? [{ value: OTHER_CITY, label: "Other cities" }] : []),
  ];
}
