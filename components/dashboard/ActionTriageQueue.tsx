'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Zap,
  Smartphone,
  Layers,
  Play,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function ActionTriageQueue() {
  const {
    cases,
    openInvestigation,
    openCustomerExperience,
    approveHumanReview,
    bulkExecuteHighProbability,
    openSimulator,
    environment,
  } = useRecovery();

  const [activeTab, setActiveTab] = useState<'URGENT' | 'READY' | 'DIAGNOSTIC'>('READY');

  const urgentCases = cases.filter(c => c.status === 'APPROVAL_REQUIRED' || c.payment.amount >= 40000);
  const readyCases = cases.filter(c => c.status === 'RECOVERY_READY' && c.prediction.recoveryProbability >= 0.75);
  const diagnosticCases = cases.filter(c => c.status === 'BLOCKED_BY_POLICY' || c.status === 'NON_RECOVERABLE' || c.prediction.recoveryProbability < 0.6);

  const displayList = activeTab === 'URGENT' ? urgentCases : activeTab === 'READY' ? readyCases : diagnosticCases;

  if (cases.length === 0) {
    return (
      <div className="fintech-card rounded-2xl p-8 border border-slate-800 shadow-lg text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto">
          <Layers className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white">No Failed Payment Events Detected</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            {environment === 'LIVE'
              ? 'Your live Razorpay webhook endpoint is listening. As soon as a payment fails or halts, it will automatically appear here for multi-agent triage.'
              : 'Switch to Test Mode or use the Test Event Generator to emit simulated payment events.'}
          </p>
        </div>
        <button
          onClick={openSimulator}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 inline-flex items-center gap-2"
        >
          <Play className="w-3.5 h-3.5 fill-white" />
          <span>Emit Test Payment Failure Event</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80 space-y-4">
      {/* Triage Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-razorpay-400 animate-pulse" />
            OPERATIONAL RECOVERY TRIAGE QUEUE
          </h3>
          <p className="text-xs text-slate-400">
            Actionable work queues organized by urgency, autonomous yield, and policy limits
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('READY')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'READY'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>Autonomous Ready ({readyCases.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('URGENT')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'URGENT'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Urgent Review ({urgentCases.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('DIAGNOSTIC')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'DIAGNOSTIC'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Diagnostics ({diagnosticCases.length})</span>
          </button>
        </div>
      </div>

      {/* Action Toolbar for Current Queue */}
      <div className="flex items-center justify-between text-xs bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
        <span className="text-slate-300">
          {activeTab === 'READY' && `⚡ ${readyCases.length} Cases validated by AI guardrails. Ready for 1-click batch dispatch.`}
          {activeTab === 'URGENT' && `🚨 ${urgentCases.length} High-value transactions exceeding policy limits. Requires manager approval.`}
          {activeTab === 'DIAGNOSTIC' && `🔍 ${diagnosticCases.length} Subscribers requiring non-automated recovery or policy adjustments.`}
        </span>

        {activeTab === 'READY' && readyCases.length > 0 && (
          <button
            onClick={bulkExecuteHighProbability}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 text-white font-bold text-xs shadow-md shadow-blue-500/20"
          >
            <Zap className="w-3 h-3 fill-white" />
            <span>Execute All Ready</span>
          </button>
        )}
      </div>

      {/* Queue Items Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <th className="pb-2.5 pl-2">Customer & Tier</th>
              <th className="pb-2.5">Amount</th>
              <th className="pb-2.5">Diagnosed Failure</th>
              <th className="pb-2.5">AI Recommended Action</th>
              <th className="pb-2.5">Expected Yield</th>
              <th className="pb-2.5 text-right pr-2">Workflow Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {displayList.map((c) => {
              const isUrgent = c.status === 'APPROVAL_REQUIRED';

              return (
                <tr
                  key={c.id}
                  className="hover:bg-slate-800/40 cursor-pointer transition-colors group"
                >
                  <td className="py-3 pl-2" onClick={() => openInvestigation(c.id)}>
                    <div className="font-bold text-white group-hover:text-blue-400 transition-colors">
                      {c.customer.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {c.customer.customerSegment} • LTV ₹{c.customer.lifetimeValue.toLocaleString('en-IN')}
                    </div>
                  </td>

                  <td className="py-3 font-bold font-mono text-white text-sm" onClick={() => openInvestigation(c.id)}>
                    ₹{c.payment.amount.toLocaleString('en-IN')}
                  </td>

                  <td className="py-3" onClick={() => openInvestigation(c.id)}>
                    <div className="text-slate-200 font-medium">{c.payment.failureReason}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{c.payment.method}</div>
                  </td>

                  <td className="py-3" onClick={() => openInvestigation(c.id)}>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium text-[11px] border border-slate-700">
                      {c.strategy.recommendedAction.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="py-3 font-mono font-bold text-emerald-400" onClick={() => openInvestigation(c.id)}>
                    ₹{c.prediction.expectedRecoveryValue.toLocaleString('en-IN')}{' '}
                    <span className="text-[10px] text-slate-400">({(c.prediction.recoveryProbability * 100).toFixed(0)}%)</span>
                  </td>

                  <td className="py-3 text-right pr-2">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Preview Phone Recovery Link */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openCustomerExperience(c.id);
                        }}
                        title="Preview Customer WhatsApp & Checkout"
                        className="p-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs transition-colors"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                      </button>

                      {isUrgent ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void approveHumanReview(c.id).catch((err) =>
                              console.warn('Approval failed:', err)
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold transition-all"
                        >
                          Approve Sign-Off
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openInvestigation(c.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-[11px] font-semibold transition-all"
                        >
                          Triage AI →
                        </button>
                      )}
                    </div>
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
