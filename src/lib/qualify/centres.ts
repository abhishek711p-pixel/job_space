/**
 * PW centres that run Qualification rounds.
 *
 * PLACEHOLDER DATA: replace names and addresses with the real centres before launch.
 * The id is stored on bookings, so never change an id once people have booked it.
 */
export type Centre = {
  id: string;
  name: string;
  city: string;
  address: string;
  /** Opens in Google Maps. */
  mapsQuery: string;
};

export const CENTRES: Centre[] = [
  {
    id: "noida-62",
    name: "PW Skills Centre, Noida",
    city: "Noida",
    address: "Sector 62, Noida, Uttar Pradesh",
    mapsQuery: "PW Skills Sector 62 Noida",
  },
  {
    id: "delhi-laxmi-nagar",
    name: "PW Skills Centre, Delhi",
    city: "Delhi",
    address: "Laxmi Nagar, New Delhi",
    mapsQuery: "Physics Wallah Laxmi Nagar Delhi",
  },
  {
    id: "bengaluru-hsr",
    name: "PW Skills Centre, Bengaluru",
    city: "Bengaluru",
    address: "HSR Layout, Bengaluru, Karnataka",
    mapsQuery: "Physics Wallah HSR Layout Bengaluru",
  },
  {
    id: "pune-kothrud",
    name: "PW Skills Centre, Pune",
    city: "Pune",
    address: "Kothrud, Pune, Maharashtra",
    mapsQuery: "Physics Wallah Kothrud Pune",
  },
  {
    id: "hyderabad-ameerpet",
    name: "PW Skills Centre, Hyderabad",
    city: "Hyderabad",
    address: "Ameerpet, Hyderabad, Telangana",
    mapsQuery: "Physics Wallah Ameerpet Hyderabad",
  },
];

export function findCentre(id: string | null | undefined): Centre | null {
  return CENTRES.find((c) => c.id === id) ?? null;
}

export function directionsUrl(centre: Centre): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(centre.mapsQuery)}`;
}

/** The centre in the learner's city first, then the rest. */
export function centresFor(city: string | null | undefined): Centre[] {
  const c = (city ?? "").toLowerCase();
  return [...CENTRES].sort(
    (a, b) => Number(b.city.toLowerCase() === c) - Number(a.city.toLowerCase() === c),
  );
}
