'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Clock,
  CheckCircle2,
  Lock,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';
import { RecoveryCase } from '@/types';

export function HighPriorityTable() {
  const { cases, openInvestigation, executeRecovery, environment } = useRecovery();

  const priorityCases = cases.slice(0, 7);

  if (cases.length === 0) {
    return null;
  }

  return (
    <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-razorpay-400" />
            HIGH-PRIORITY RECOVERY CASES
          </h3>
          <p className="text-xs text-slate-400">
            Cases ranked by recoverable revenue yield and customer lifetime value
          </p>
        </div>

        <Link
          href="/cases"
          className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 group"
        >
          <span>View All ({cases.length}) Cases</span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <th className="pb-3 pl-2">Customer</th>
              <th className="pb-3">Amount</th>
              <th className="pb-3">Failure Reason</th>
              <th className="pb-3">AI Probability</th>
              <th className="pb-3">Recommended Strategy</th>
              <th className="pb-3">Guardrail Status</th>
              <th className="pb-3 text-right pr-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {priorityCases.map((c) => {
              let statusBadge = (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Ready
                </span>
              );

              if (c.status === 'APPROVAL_REQUIRED') {
                statusBadge = (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30 animate-pulse">
                    Approval Req.
                  </span>
                );
              } else if (c.status === 'RECOVERED') {
                statusBadge = (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 w-fit">
                    <CheckCircle2 className="w-3 h-3" /> Recovered
                  </span>
                );
              } else if (c.status === 'BLOCKED_BY_POLICY') {
                statusBadge = (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    Policy Blocked
                  </span>
                );
              }

              return (
                <tr
                  key={c.id}
                  onClick={() => openInvestigation(c.id)}
                  className="hover:bg-slate-800/40 cursor-pointer transition-colors group"
                >
                  <td className="py-3.5 pl-2">
                    <div className="font-semibold text-white group-hover:text-blue-400 transition-colors">
                      {c.customer.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {c.customer.customerSegment} • LTV ₹{(c.customer.lifetimeValue / 1000).toFixed(0)}k
                    </div>
                  </td>

                  <td className="py-3.5 font-bold font-mono text-white text-sm">
                    ₹{c.payment.amount.toLocaleString('en-IN')}
                  </td>

                  <td className="py-3.5">
                    <div className="text-slate-200 font-medium">{c.payment.failureReason}</div>
                    <div className="text-[10px] text-slate-400">{c.payment.method}</div>
                  </td>

                  <td className="py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            c.prediction.recoveryProbability >= 0.8
                              ? 'bg-emerald-400'
                              : c.prediction.recoveryProbability >= 0.6
                              ? 'bg-blue-400'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${c.prediction.recoveryProbability * 100}%` }}
                        />
                      </div>
                      <span className="font-mono font-bold text-white">
                        {(c.prediction.recoveryProbability * 100).toFixed(0)}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5">
                    <span className="px-2 py-1 rounded-md bg-slate-800 text-slate-200 font-medium text-[11px] border border-slate-700/80">
                      {c.strategy.recommendedAction.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="py-3.5">{statusBadge}</td>

                  <td className="py-3.5 text-right pr-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openInvestigation(c.id);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/30 text-[11px] font-semibold transition-all group-hover:border-blue-500/60"
                    >
                      Investigate AI →
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
