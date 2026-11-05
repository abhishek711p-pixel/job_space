export default function Loading() {
  return (
    <div className="animate-pulse px-4 pt-6" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-9 w-32 rounded-full" />
      <div className="bg-line mt-8 h-8 w-4/5 rounded-lg" />
      <div className="bg-line mt-2 h-8 w-1/2 rounded-lg" />
      <div className="bg-line mt-6 h-14 rounded-2xl" />
      <div className="mt-5 flex gap-2">
        <div className="bg-line h-10 w-28 rounded-full" />
        <div className="bg-line h-10 w-24 rounded-full" />
        <div className="bg-line h-10 w-24 rounded-full" />
      </div>
      <div className="bg-line mt-10 h-56 rounded-2xl" />
    </div>
  );
}
