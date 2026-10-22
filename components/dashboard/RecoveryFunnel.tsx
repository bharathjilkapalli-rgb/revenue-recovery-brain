'use client';

import React from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert, Cpu, Sparkles, Zap } from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function RecoveryFunnel() {
  const { metrics, environment } = useRecovery();

  const totalFailed = metrics.totalFailedCount || 0;
  const investigated = metrics.investigatedCount || 0;
  const recoverable = metrics.recoverableCount || 0;
  const executed = metrics.executedCount || 0;
  const recoveredAmt = metrics.recoveredRevenue || 0;

  const recoverablePct = totalFailed > 0 ? ((recoverable / totalFailed) * 100).toFixed(1) : '0';
  const executedPct = recoverable > 0 ? ((executed / recoverable) * 100).toFixed(0) : '0';

  const stages = [
    {
      label: 'DETECTED FAILURES',
      count: totalFailed.toString(),
      value: `₹${metrics.revenueAtRisk.toLocaleString('en-IN')}`,
      subtext: environment === 'TEST' ? 'Test sandbox payment events' : 'Real-time webhook failures',
      color: 'from-rose-500/20 to-rose-900/10 border-rose-500/30 text-rose-300',
      badge: '100%',
      icon: ShieldAlert,
    },
    {
      label: 'AI INVESTIGATED',
      count: investigated.toString(),
      value: `${totalFailed > 0 ? '100%' : '0%'} Audited`,
      subtext: 'Root cause & LTV context',
      color: 'from-blue-500/20 to-blue-900/10 border-blue-500/30 text-blue-300',
      badge: `${totalFailed > 0 ? '100%' : '0%'}`,
      icon: Cpu,
    },
    {
      label: 'RECOVERABLE',
      count: recoverable.toString(),
      value: `₹${metrics.predictedRecoverable.toLocaleString('en-IN')}`,
      subtext: `${recoverablePct}% Viable yield`,
      color: 'from-cyan-500/20 to-cyan-900/10 border-cyan-500/30 text-cyan-300',
      badge: `${recoverablePct}%`,
      icon: Sparkles,
    },
    {
      label: 'WORKFLOW DISPATCHED',
      count: executed.toString(),
      value: 'Autonomous Actions',
      subtext: '1-click link / smart retry',
      color: 'from-purple-500/20 to-purple-900/10 border-purple-500/30 text-purple-300',
      badge: `${executedPct}%`,
      icon: Zap,
    },
    {
      label: 'REVENUE SETTLED',
      count: `₹${recoveredAmt.toLocaleString('en-IN')}`,
      value: `${metrics.recoveryRate}% Success Rate`,
      subtext: metrics.hasEnoughData ? `+${metrics.aiImpactRate}% vs baseline` : 'Baseline in progress',
      color: 'from-emerald-500/20 to-emerald-900/10 border-emerald-500/30 text-emerald-300',
      badge: environment === 'TEST' ? 'TEST' : 'CONFIRMED',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            REVENUE RECOVERY FUNNEL
          </h3>
          <p className="text-xs text-slate-400">
            Database-backed multi-agent pipeline efficiency from failure detection to fund settlement
          </p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-medium">
          {environment} Mode Funnel
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;

          return (
            <div key={idx} className="relative group">
              <div
                className={`p-4 rounded-xl border bg-gradient-to-b ${stage.color} h-full flex flex-col justify-between transition-all group-hover:scale-[1.02]`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      {stage.label}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-slate-300">
                      {stage.badge}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-4 h-4 opacity-80" />
                    <span className="text-xl font-extrabold text-white font-mono tracking-tight">
                      {stage.count}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-200">
                    {stage.value}
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 pt-3 mt-2 border-t border-white/5">
                  {stage.subtext}
                </div>
              </div>

              {/* Arrow connector for desktop */}
              {idx < stages.length - 1 && (
                <div className="hidden md:flex absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-4 h-4 rounded-full bg-slate-900 border border-slate-700 items-center justify-center text-slate-400">
                  <ArrowRight className="w-2.5 h-2.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
