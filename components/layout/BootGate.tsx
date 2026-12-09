'use client';

import React from 'react';
import { useRecovery } from '@/lib/store/recoveryContext';

/**
 * Holds the application shell until the first workspace read completes, so a
 * pitch demo never flashes an empty dashboard while the API responds.
 */
export function BootGate({ children }: { children: React.ReactNode }) {
  const { isLoading, loadError } = useRecovery();

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin" />
          <p className="text-sm text-slate-400">Loading workspace…</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen p-6">
        <div className="max-w-md rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <h2 className="text-sm font-semibold text-red-300 mb-1">Could not load the workspace</h2>
          <p className="text-sm text-red-200/70">{loadError}</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
