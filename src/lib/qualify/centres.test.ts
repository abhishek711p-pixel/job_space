import { describe, expect, it } from "vitest";
import {
  checkCentre,
  distanceKm,
  formatKm,
  mapsUrl,
  parseCentreCsv,
  parseMapsLink,
  readBrand,
  readCsv,
  sortCentres,
  type Centre,
} from "@/lib/qualify/centres";

const centre = (
  id: string,
  city: string,
  state: string,
  latitude: number,
  longitude: number,
): Centre => ({
  id,
  name: `PW ${city}`,
  brand: "PW_SKILLS",
  address: `${city} address`,
  city,
  state,
  pincode: null,
  latitude,
  longitude,
});

const blr = centre("blr", "Bengaluru", "Karnataka", 12.9716, 77.5946);
const mys = centre("mys", "Mysuru", "Karnataka", 12.2958, 76.6394);
const del = centre("del", "New Delhi", "Delhi", 28.6139, 77.209);
const pune = centre("pune", "Pune", "Maharashtra", 18.5204, 73.8567);

describe("distanceKm", () => {
  it("is about right between two cities", () => {
    const km = distanceKm(blr, del);
    expect(km).toBeGreaterThan(1700);
    expect(km).toBeLessThan(1760);
    expect(distanceKm(blr, blr)).toBe(0);
  });
});

describe("formatKm", () => {
  it("reads naturally", () => {
    expect(formatKm(0.42)).toBe("400 m");
    expect(formatKm(0.01)).toBe("50 m");
    expect(formatKm(3.24)).toBe("3.2 km");
    expect(formatKm(48.6)).toBe("49 km");
    expect(formatKm(1240.2)).toBe("1,240 km");
  });
});

describe("sortCentres", () => {
  it("puts the nearest first when the learner's location is known", () => {
    const here = { latitude: 12.95, longitude: 77.6 };
    const sorted = sortCentres([del, pune, mys, blr], here);
    expect(sorted.map((c) => c.id)).toEqual(["blr", "mys", "pune", "del"]);
    expect(sorted[0].km).toBeLessThan(5);
  });

  it("without a location, puts centres nearest their city first, without a distance", () => {
    const sorted = sortCentres([del, pune, mys, blr], null, "Bangalore");
    expect(sorted.map((c) => c.id)).toEqual(["blr", "mys", "pune", "del"]);
    expect(sorted.every((c) => c.km === null)).toBe(true);
    expect(sortCentres([blr, pune, del], null, "Noida").map((c) => c.id)).toEqual([
      "del",
      "pune",
      "blr",
    ]);
  });

  it("with a city it doesn't know, lists centres A to Z by city", () => {
    expect(sortCentres([del, pune, mys, blr], null, "Hosur").map((c) => c.id)).toEqual([
      "blr",
      "mys",
      "del",
      "pune",
    ]);
    expect(sortCentres([pune, del], null, null).map((c) => c.id)).toEqual(["del", "pune"]);
  });
});

describe("parseMapsLink", () => {
  it("reads the place pin, a query and the map centre", () => {
    expect(
      parseMapsLink(
        "https://www.google.com/maps/place/PW/@12.9,77.5,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d12.9121!4d77.6446",
      ),
    ).toEqual({ latitude: 12.9121, longitude: 77.6446 });
    expect(parseMapsLink("https://maps.google.com/?q=28.6139,77.209")).toEqual({
      latitude: 28.6139,
      longitude: 77.209,
    });
    expect(parseMapsLink("https://www.google.com/maps/@18.52,73.85,15z")).toEqual({
      latitude: 18.52,
      longitude: 73.85,
    });
    expect(parseMapsLink("17.385, 78.4867")).toEqual({ latitude: 17.385, longitude: 78.4867 });
  });

  it("gives up on links without a spot", () => {
    expect(parseMapsLink("https://maps.app.goo.gl/abc123")).toBe(null);
    expect(parseMapsLink("PW Skills Noida")).toBe(null);
  });

  it("round trips with mapsUrl", () => {
    expect(parseMapsLink(mapsUrl(blr))).toEqual({ latitude: 12.9716, longitude: 77.5946 });
  });
});

describe("readBrand", () => {
  it("takes codes and names", () => {
    expect(readBrand("PW_IOI")).toBe("PW_IOI");
    expect(readBrand("PW Pathshala")).toBe("PW_PATHSHALA");
    expect(readBrand("pwvidyapeeth")).toBe("PW_VIDYAPEETH");
    expect(readBrand("Allen")).toBe(null);
  });
});

describe("checkCentre", () => {
  const good = {
    name: "PW Skills  Noida",
    brand: "PW Skills",
    address: "Sector 62, Noida",
    city: "Noida",
    state: "Uttar Pradesh",
    pincode: "201309",
  };

  it("accepts a Maps link or coordinates", () => {
    const a = checkCentre({ ...good, mapsLink: "https://maps.google.com/?q=28.6270,77.3727" });
    expect(a.ok && a.centre).toMatchObject({ name: "PW Skills Noida", latitude: 28.627 });
    const b = checkCentre({ ...good, latitude: "28.6270", longitude: "77.3727" });
    expect(b.ok).toBe(true);
  });

  it("explains what's wrong", () => {
    const r = checkCentre({
      ...good,
      brand: "x",
      pincode: "12",
      latitude: "77.37",
      longitude: "28.62",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.brand).toBeTruthy();
      expect(r.errors.pincode).toBeTruthy();
      expect(r.errors.location).toMatch(/outside India/);
    }
    const noSpot = checkCentre({ ...good, mapsLink: "https://maps.app.goo.gl/abc" });
    expect(!noSpot.ok && noSpot.errors.location).toMatch(/long link/);
  });
});

describe("readCsv", () => {
  it("handles quotes, commas and Windows line ends", () => {
    expect(readCsv('a,"b, c","d ""e"""\r\n1,2,3\n')).toEqual([
      ["a", "b, c", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("parseCentreCsv", () => {
  it("reads good rows and reports bad ones by line", () => {
    const csv = [
      "Name,Brand,Address,City,State,Pincode,Maps link",
      '"PW Skills, Noida",PW Skills,"Sector 62, Noida",Noida,Uttar Pradesh,201309,https://maps.google.com/?q=28.627,77.3727',
      "Bad one,Allen,x,y,z,,",
    ].join("\n");
    const { centres, errors } = parseCentreCsv(csv);
    expect(centres).toHaveLength(1);
    expect(centres[0]).toMatchObject({
      name: "PW Skills, Noida",
      brand: "PW_SKILLS",
      pincode: "201309",
    });
    expect(errors).toHaveLength(1);
    expect(errors[0].line).toBe(3);
  });

  it("needs the main columns", () => {
    expect(parseCentreCsv("name,city\nA,B").errors[0].message).toMatch(/brand, address, state/);
  });
});
