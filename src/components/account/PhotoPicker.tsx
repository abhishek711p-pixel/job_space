"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { PassportPhoto } from "@/components/passport/PassportCard";
import { removePhotoAction, uploadPhotoAction } from "@/app/profile/actions";

const SIZE = 320;

/** Crops to a centred square and shrinks to 320px, so uploads stay around 30 KB. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("NO_CANVAS");
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("NO_BLOB"))), "image/jpeg", 0.86),
  );
}

export default function PhotoPicker({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const uploaded = Boolean(photoUrl?.startsWith("/api/photo/"));

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Choose a photo, like a JPG or PNG.");
      return;
    }
    startTransition(async () => {
      try {
        const blob = await shrink(file);
        const form = new FormData();
        form.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
        const result = await uploadPhotoAction(form);
        if (!result.ok) setError(result.error);
        else router.refresh();
      } catch {
        setError("Couldn't read that photo. Try another one.");
      }
    });
  }

  function onRemove() {
    setError("");
    startTransition(async () => {
      const result = await removePhotoAction();
      if (!result.ok) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-center">
      <div className="relative">
        <PassportPhoto
          name={name}
          photoUrl={photoUrl}
          className={`h-16 w-16 rounded-full text-xl ${pending ? "opacity-50" : ""}`}
        />
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={pending}
          aria-label={photoUrl ? "Change photo" : "Add a photo"}
          className="bg-fg text-canvas ring-surface absolute -right-1 -bottom-1 grid h-7 w-7 place-items-center rounded-full ring-2 transition hover:opacity-90 disabled:opacity-60"
        >
          <Camera size={14} aria-hidden />
        </button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          onChange={onPick}
        />
      </div>
      {uploaded && (
        <button
          type="button"
          onClick={onRemove}
          disabled={pending}
          className="text-subtle hover:text-fg mt-1.5 text-[12px] underline underline-offset-2"
        >
          Remove
        </button>
      )}
      {error && (
        <p role="alert" className="text-danger mt-1 max-w-[9rem] text-center text-[12px]">
          {error}
        </p>
      )}
    </div>
  );
}
