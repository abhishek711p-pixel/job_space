import Image from "next/image";

type Props = {
  name: string;
  /** Kept for callers; letter tiles are one neutral style, without brand colour. */
  color?: string;
  logoUrl?: string | null;
  size?: number;
  className?: string;
};

export default function CompanyLogo({ name, logoUrl, size = 48, className = "" }: Props) {
  const radius = size >= 52 ? "rounded-2xl" : "rounded-xl";

  const letter = name.charAt(0);
  const fontSize = Math.round(size * 0.38);

  if (logoUrl) {
    return (
      <span
        className={`border-line relative grid shrink-0 place-items-center overflow-hidden border bg-white ${radius} ${className}`}
        style={{ width: size, height: size }}
      >
        <Image
          src={logoUrl}
          alt=""
          aria-hidden
          width={size}
          height={size}
          unoptimized
          loading="lazy"
          data-saver-hide=""
          className="h-full w-full object-contain p-1"
        />
        <span
          aria-hidden
          data-saver-show=""
          className="bg-canvas text-fg absolute inset-0 grid place-items-center font-semibold"
          style={{ fontSize }}
        >
          {letter}
        </span>
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={`border-line bg-canvas text-fg grid shrink-0 place-items-center border font-semibold ${radius} ${className}`}
      style={{ width: size, height: size, fontSize }}
    >
      {letter}
    </span>
  );
}
