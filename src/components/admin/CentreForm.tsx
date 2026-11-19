"use client";

import { useActionState, useState } from "react";
import Link from "@/components/ui/Link";
import { ExternalLink } from "lucide-react";
import type { CentreFormState } from "@/app/admin/centres/actions";
import Select from "@/components/ui/Select";
import { CENTRE_BRANDS, CENTRE_BRAND_LABELS, mapsUrl, parseMapsLink } from "@/lib/qualify/centres";

type Props = {
  action: (prev: CentreFormState, formData: FormData) => Promise<CentreFormState>;
  initial: Record<string, string>;
  submitLabel: string;
};

/** Add or edit one test centre. The location comes from a Google Maps link or lat/lng. */
export default function CentreForm({ action, initial, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const values = state.values ?? initial;
  const err = (k: string) => state.errors?.[k];
  // Follows what is typed, so the admin can check the pin before saving.
  const [spot, setSpot] = useState({
    mapsLink: values.mapsLink ?? "",
    latitude: values.latitude ?? "",
    longitude: values.longitude ?? "",
  });
  const preview = previewPoint(spot);

  const field = (
    name: string,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label className="block">
      <span className="text-fg text-sm font-semibold">{label}</span>
      <input
        name={name}
        defaultValue={values[name] ?? ""}
        aria-invalid={err(name) ? true : undefined}
        className="ui-input mt-1.5"
        {...props}
      />
      {err(name) && <span className="text-danger mt-1 block text-sm">{err(name)}</span>}
    </label>
  );

  return (
    <form
      key={state.submittedAt ?? 0}
      action={formAction}
      onChange={(e) => {
        const t: EventTarget = e.target;
        if (t instanceof HTMLInputElement && t.name in spot)
          setSpot((s) => ({ ...s, [t.name]: t.value }));
      }}
      className="border-line bg-surface grid gap-5 rounded-2xl border p-4 md:grid-cols-2 md:p-6"
    >
      {field("name", "Centre name", { placeholder: "PW Vidyapeeth, Laxmi Nagar", maxLength: 120 })}
      <label className="block">
        <span className="text-fg text-sm font-semibold">Brand</span>
        <Select name="brand" defaultValue={values.brand || "PW_SKILLS"} className="mt-1.5">
          {CENTRE_BRANDS.map((b) => (
            <option key={b} value={b}>
              {CENTRE_BRAND_LABELS[b]}
            </option>
          ))}
        </Select>
        {err("brand") && <span className="text-danger mt-1 block text-sm">{err("brand")}</span>}
      </label>
      <div className="md:col-span-2">
        {field("address", "Full address", {
          placeholder: "Building, street, area",
          maxLength: 300,
        })}
      </div>
      {field("city", "City", { placeholder: "New Delhi", maxLength: 60 })}
      {field("state", "State", { placeholder: "Delhi", maxLength: 60 })}
      {field("pincode", "Pincode (optional)", { inputMode: "numeric", maxLength: 6 })}

      <fieldset className="border-line rounded-xl border p-4 md:col-span-2">
        <legend className="text-fg px-1 text-sm font-semibold">Exact location</legend>
        <p className="text-subtle text-sm">
          Open the centre in Google Maps, then copy the link from the address bar (the long one, not
          a maps.app.goo.gl share link). Or type the latitude and longitude.
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_140px_140px]">
          {field("mapsLink", "Google Maps link", {
            placeholder: "https://www.google.com/maps/place/…",
          })}
          {field("latitude", "Latitude", { inputMode: "decimal", placeholder: "28.6304" })}
          {field("longitude", "Longitude", { inputMode: "decimal", placeholder: "77.2777" })}
        </div>
        {err("location") && <p className="text-danger mt-2 text-sm">{err("location")}</p>}
        {preview && (
          <a
            href={mapsUrl(preview)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent mt-3 inline-flex items-center gap-1.5 text-sm font-semibold"
          >
            <ExternalLink size={14} aria-hidden />
            Check this spot on Google Maps
          </a>
        )}
      </fieldset>

      {state.message && (
        <p role="alert" className="text-danger text-sm md:col-span-2">
          {state.message}
        </p>
      )}
      <div className="flex gap-3 md:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-fg text-canvas rounded-xl px-5 py-2.5 text-[15px] font-semibold disabled:opacity-50"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link
          href="/admin/centres"
          className="border-line text-fg rounded-xl border px-5 py-2.5 text-[15px] font-semibold"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

function previewPoint(spot: { mapsLink: string; latitude: string; longitude: string }) {
  const lat = Number(spot.latitude);
  const lng = Number(spot.longitude);
  if (
    spot.latitude.trim() &&
    spot.longitude.trim() &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  ) {
    return { latitude: lat, longitude: lng };
  }
  return spot.mapsLink.trim() ? parseMapsLink(spot.mapsLink) : null;
}
