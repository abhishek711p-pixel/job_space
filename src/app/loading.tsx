export default function Loading() {
  return (
    <div className="animate-pulse px-4 pt-6" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-32 rounded-full bg-line" />
      <div className="mt-8 h-8 w-4/5 rounded-lg bg-line" />
      <div className="mt-2 h-8 w-1/2 rounded-lg bg-line" />
      <div className="mt-6 h-14 rounded-2xl bg-line" />
      <div className="mt-5 flex gap-2">
        <div className="h-10 w-28 rounded-full bg-line" />
        <div className="h-10 w-24 rounded-full bg-line" />
        <div className="h-10 w-24 rounded-full bg-line" />
      </div>
      <div className="mt-10 h-56 rounded-2xl bg-line" />
    </div>
  );
}
