'use client';

import React from 'react';
import { AlertCircle, ArrowRight, ShieldCheck, Zap, Sparkles, CheckCircle2 } from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function RevenueLeakBanner() {
  const { revenueLeaks, openLeakWizard, environment } = useRecovery();

  if (!revenueLeaks || revenueLeaks.length === 0) {
    return (
      <div className="rounded-2xl p-4 bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>SYSTEMIC HEALTH NORMAL</span>
              <span className="text-[10px] font-mono text-emerald-400 font-normal">({environment} MODE)</span>
            </div>
            <p className="text-[11px] text-slate-400">
              No significant recurring failure anomalies or card expiration cluster leaks detected in active records.
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          HEALTHY
        </span>
      </div>
    );
  }

  const primaryLeak = revenueLeaks[0];

  return (
    <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-rose-950/40 via-purple-950/30 to-blue-950/40 border border-rose-500/40 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Ambient Red/Purple Glow */}
      <div className="absolute -left-12 -top-12 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-start gap-3.5 relative z-10">
        <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 shrink-0 mt-0.5 animate-pulse">
          <AlertCircle className="w-5 h-5" />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-bold font-mono tracking-wider text-rose-300 uppercase px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/30">
              REVENUE LEAK DETECTED ({environment} MODE)
            </span>
            <span className="text-xs text-rose-200 font-semibold">
              ₹{primaryLeak.potentialRevenueAtRisk.toLocaleString('en-IN')} at risk across {primaryLeak.affectedCustomersCount} accounts
            </span>
          </div>

          <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
            {primaryLeak.primaryCause}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 relative z-10">
        <button
          onClick={() => openLeakWizard(primaryLeak.id)}
          className="w-full md:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-razorpay-500 hover:from-rose-600 hover:to-razorpay-600 text-white font-bold text-xs shadow-lg shadow-rose-500/20 transition-all flex items-center justify-center gap-2 hover:scale-105"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Launch Remediation Wizard</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
