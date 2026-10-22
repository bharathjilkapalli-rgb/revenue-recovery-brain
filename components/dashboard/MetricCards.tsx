'use client';

import React from 'react';
import {
  AlertOctagon,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Info,
  Calculator,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function MetricCards() {
  const { metrics, openExplainability, environment } = useRecovery();

  const isDemo = environment === 'TEST';

  const cards = [
    {
      key: 'revenueAtRisk' as const,
      title: 'REVENUE AT RISK',
      value: `₹${metrics.revenueAtRisk.toLocaleString('en-IN')}`,
      subtitle: metrics.activeCaseCount > 0 
        ? `Based on ${metrics.activeCaseCount} active failed cases`
        : 'No active recovery cases',
      icon: AlertOctagon,
      accent: 'border-rose-500/30 text-rose-400 bg-rose-500/10',
      badge: metrics.activeCaseCount > 0 ? `${metrics.activeCaseCount} Unrecovered` : 'All Clear',
      badgeColor: metrics.activeCaseCount > 0 ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      sourceNote: isDemo ? 'Test Mode Sandbox Data' : 'Live payment.failed Webhooks',
    },
    {
      key: 'predictedRecoverable' as const,
      title: 'AI-PREDICTED RECOVERABLE',
      value: `₹${metrics.predictedRecoverable.toLocaleString('en-IN')}`,
      subtitle: metrics.activeCaseCount > 0
        ? `Calculated from ${metrics.activeCaseCount} evaluated cases`
        : 'Zero outstanding recoverable GMV',
      icon: Sparkles,
      accent: 'border-blue-500/30 text-blue-400 bg-blue-500/10',
      badge: metrics.revenueAtRisk > 0 ? `${Math.round((metrics.predictedRecoverable / metrics.revenueAtRisk) * 100)}% Potential Yield` : '0% Potential',
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      sourceNote: 'Weighted Probability Sum',
    },
    {
      key: 'recoveryRate' as const,
      title: 'CURRENT RECOVERY RATE',
      value: metrics.totalFailedCount > 0 ? `${metrics.recoveryRate}%` : '0%',
      subtitle: `₹${metrics.recoveredRevenue.toLocaleString('en-IN')} recovered & settled`,
      icon: TrendingUp,
      accent: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10',
      badge: `${metrics.executedCount} Recovered`,
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      sourceNote: 'Confirmed Settlement Ratio',
    },
    {
      key: 'aiImpactRate' as const,
      title: 'AI RECOVERY UPLIFT',
      value: metrics.aiImpactRate !== null ? `+${metrics.aiImpactRate}%` : 'Baseline Unavailable',
      subtitle: metrics.hasEnoughData
        ? `Measured vs standard 52% baseline`
        : 'Requires 5+ completed outcomes',
      icon: Zap,
      accent: 'border-purple-500/30 text-purple-400 bg-purple-500/10',
      badge: metrics.hasEnoughData ? 'Statistically Valid' : 'Collecting Data',
      badgeColor: metrics.hasEnoughData ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' : 'bg-slate-800 text-slate-400 border-slate-700',
      sourceNote: 'Historical Outcome Delta',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;

        return (
          <div
            key={idx}
            onClick={() => openExplainability(card.key)}
            className="fintech-card fintech-card-hover rounded-2xl p-5 relative overflow-hidden group shadow-lg cursor-pointer transition-all border border-slate-800 hover:border-blue-500/50"
            title="Click to view full mathematical derivation and database explainability"
          >
            {/* Background Ambient Glow */}
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-blue-500/5 group-hover:bg-blue-500/10 blur-xl transition-all" />

            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                {card.title}
                <Calculator className="w-3 h-3 opacity-0 group-hover:opacity-100 text-blue-400 transition-opacity" />
              </span>
              <div className={`p-2 rounded-xl border ${card.accent}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight font-mono">
                {card.value}
              </span>
            </div>

            <div className="text-xs text-slate-400 mb-3">
              {card.subtitle}
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${card.badgeColor}`}>
                {card.badge}
              </span>
              <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1 group-hover:text-blue-400 transition-colors">
                <Info className="w-3 h-3" />
                {card.sourceNote}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
