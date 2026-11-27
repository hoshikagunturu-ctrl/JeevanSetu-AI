export function SkeletonLoader({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Loading demonstration content">
      <div className="h-4 w-2/5 rounded-full bg-gradient-to-r from-lavender/35 to-peach/35" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-3.5 rounded-full bg-charcoal/10"
          style={{ width: `${92 - idx * 14}%` }}
        />
      ))}
    </div>
  );
}
