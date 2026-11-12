/** Two tone section heading: bold lead, muted rest. */
export default function SectionTitle({
  id,
  title,
  rest,
  dark = false,
}: {
  id?: string;
  title: string;
  rest: string;
  dark?: boolean;
}) {
  return (
    <h2
      id={id}
      className={`text-[28px] leading-[1.12] font-bold tracking-[-0.03em] md:text-[40px] ${dark ? "text-ink-fg" : "text-fg"}`}
    >
      {title} <span className={dark ? "text-ink-fg/55" : "text-muted"}>{rest}</span>
    </h2>
  );
}
