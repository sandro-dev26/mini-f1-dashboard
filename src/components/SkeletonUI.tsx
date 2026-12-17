function SkeletonUI({ variant }: { variant: "table" | "nextGP" }) {
  const rows = variant === "table" ? 8 : 5;
  const bar = variant === "table" ? "h-8 w-full" : "h-7 w-64";

  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex flex-col gap-2 motion-safe:animate-pulse"
    >
      <div className="h-8 w-48 rounded bg-slate-500/30" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${bar} rounded bg-slate-500/20`} />
      ))}
    </div>
  );
}

export default SkeletonUI;
