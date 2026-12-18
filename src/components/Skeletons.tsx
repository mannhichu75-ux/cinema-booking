import React from 'react';

export const MovieGridSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-3 animate-pulse">
          <div className="aspect-[3/4] rounded-md bg-zinc-900 border border-zinc-800/60" />
          <div className="h-4 w-3/4 rounded bg-zinc-900" />
          <div className="h-3 w-1/2 rounded bg-zinc-900/80" />
        </div>
      ))}
    </div>
  );
};

export const PageLoader: React.FC<{ label?: string }> = ({ label = 'Đang tải dữ liệu rạp...' }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-zinc-400">
    <div className="h-9 w-9 rounded-full border-2 border-zinc-800 border-t-[#E50914] animate-spin" />
    <p className="text-sm tracking-wide">{label}</p>
  </div>
);
