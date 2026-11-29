// src/components/environment-badge.tsx
'use client';

export function EnvironmentBadge() {
  const env = process.env.NEXT_PUBLIC_DEPLOY_ENV;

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
