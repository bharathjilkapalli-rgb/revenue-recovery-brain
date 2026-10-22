'use client';

import React from 'react';
import {
  X,
  Calculator,
  Database,
  Clock,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Info,
  Layers,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function MetricExplainabilityModal() {
  const { activeExplainability, closeExplainability } = useRecovery();

  if (!activeExplainability) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#09111e] border-2 border-blue-500/50 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between animate-slide-up">
        {/* Glow */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  METRIC EXPLAINABILITY AUDIT
                </h3>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                  activeExplainability.isDemoData
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}>
                  {activeExplainability.isDemoData ? 'TEST MODE CALCULATION' : 'LIVE DB DATA'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Transparent mathematical derivation of financial metrics from underlying records
              </p>
            </div>
          </div>

          <button
            onClick={closeExplainability}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metric Overview Card */}
        <div className="my-5 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-baseline justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {activeExplainability.label}
              </span>
              <span className="text-3xl font-extrabold font-mono text-white tracking-tight">
                {activeExplainability.currentValueFormatted}
              </span>
            </div>
            <div className="text-right font-mono text-xs text-slate-400">
              <div>Active Cases: <strong className="text-blue-400">{activeExplainability.activeCaseCount}</strong></div>
              <div>Total Evaluated: <strong className="text-slate-200">{activeExplainability.totalCasesEvaluated}</strong></div>
            </div>
          </div>

          {/* Mathematical Formula */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-blue-500/30 space-y-1.5">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5" />
              Mathematical Formula
            </span>
            <div className="p-2.5 rounded-xl bg-slate-900 font-mono text-xs text-emerald-300 border border-slate-800">
              {activeExplainability.formula}
            </div>
          </div>

          {/* Data Source Description */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-slate-400" />
              Data Source & Verification
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {activeExplainability.dataSourceDescription}
            </p>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>Timestamp: {activeExplainability.lastCalculatedAt}</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Deterministic
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={closeExplainability}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Close Audit Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}
