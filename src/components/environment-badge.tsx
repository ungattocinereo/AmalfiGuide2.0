// src/components/environment-badge.tsx
'use client';

export function EnvironmentBadge() {
  // Vercel's Git integration sets NEXT_PUBLIC_VERCEL_ENV; treat its previews as dev.
  const env =
    process.env.NEXT_PUBLIC_DEPLOY_ENV ??
    (process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview' ? 'development' : undefined);

  // Only show in dev and stage — never in production
  if (!env || env === 'production') return null;

  const colors: Record<string, string> = {
    development: 'bg-green-500',
    staging: 'bg-yellow-500',
  };

  return (
    <div
      className={`pointer-events-none fixed left-1/2 top-1 z-[9999] -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white opacity-80 shadow-lg ${colors[env] ?? 'bg-gray-500'}`}
    >
      {env.toUpperCase()}
    </div>
  );
}
