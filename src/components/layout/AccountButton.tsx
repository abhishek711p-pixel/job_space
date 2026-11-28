import Link from "@/components/ui/Link";

export default function AccountButton({
  name,
  photoUrl = null,
}: {
  name: string | null;
  photoUrl?: string | null;
}) {
  const first = name?.trim().split(/\s+/)[0] || "Account";
  const initial = (name?.trim()[0] ?? "?").toUpperCase();

  return (
    <Link
      href="/profile"
      title="My space"
      className="border-line bg-surface text-fg hover:border-accent/50 flex items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-[14px] font-medium transition-colors"
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="bg-accent-soft h-7 w-7 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="bg-accent-soft text-accent grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold"
        >
          {initial}
        </span>
      )}
      <span className="max-w-[8rem] truncate">{first}</span>
      <span className="sr-only">, open My space</span>
    </Link>
  );
}
