import Image from "next/image";

type Props = {
  name: string;
  color: string;
  logoUrl?: string | null;
  /** Box size in px. */
  size?: number;
  className?: string;
};

/**
 * Company logo when one is uploaded, otherwise the first letter on the brand colour.
 * Logos sit on white so transparent PNGs read well in dark mode too. With Data
 * saver on, the logo is never downloaded and the letter shows instead.
 */
export default function CompanyLogo({ name, color, logoUrl, size = 48, className = "" }: Props) {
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
        {/* Data saver: the letter instead of downloading the logo. */}
        <span
          aria-hidden
          data-saver-show=""
          className="absolute inset-0 grid place-items-center font-semibold text-white"
          style={{ backgroundColor: color, fontSize }}
        >
          {letter}
        </span>
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center font-semibold text-white ${radius} ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        fontSize,
      }}
    >
      {letter}
    </span>
  );
}
