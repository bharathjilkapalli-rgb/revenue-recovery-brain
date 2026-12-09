'use client';

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  User,
  CreditCard,
  Zap,
  Cpu,
  Lock,
  Smartphone,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';
import { RecoveryAction } from '@/types';
import { LiveExecutionTimeline } from './LiveExecutionTimeline';

export function CaseInvestigationModal() {
  const {
    activeCase,
    closeInvestigation,
    executeRecovery,
    approveHumanReview,
    openCustomerExperience,
  } = useRecovery();

  const [isExecutingLive, setIsExecutingLive] = useState(false);
  const [selectedStrategyAction, setSelectedStrategyAction] = useState<RecoveryAction | null>(null);

  if (!activeCase) return null;

  const { payment, customer, diagnosis, prediction, customerContext, strategy, guardrail, status } = activeCase;

  const isRecovered = status === 'RECOVERED';
  const isBlocked = guardrail.status === 'BLOCKED';
  const requiresApproval = guardrail.status === 'HUMAN_APPROVAL_REQUIRED';

  const handleExecute = async () => {
    setIsExecutingLive(true);
  };

  const handleTimelineComplete = async () => {
    await executeRecovery(activeCase.id, selectedStrategyAction || undefined);
    setIsExecutingLive(false);
  };

  const handlePreviewCustomer = () => {
    openCustomerExperience(activeCase.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="bg-[#09111e] border border-slate-700/80 rounded-3xl max-w-4xl w-full my-8 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header Bar */}
        <div className="p-6 border-b border-slate-800 bg-[#070d18] flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">AI CASE INVESTIGATION</h3>
                <span className="font-mono text-xs text-blue-400 font-semibold bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                  {payment.id || payment.externalPaymentId}
                </span>
                {isRecovered && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold text-xs border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> RECOVERED
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Multi-agent context diagnosis and next best recovery action evaluation
              </p>
            </div>
          </div>

          <button
            onClick={closeInvestigation}
            className="p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Live Execution Timeline view if running */}
          {isExecutingLive ? (
            <LiveExecutionTimeline
              caseObj={activeCase}
              onComplete={handleTimelineComplete}
            />
          ) : (
            <>
              {/* Row 1: Payment & Customer Context Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Payment Overview */}
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                      Payment Details
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                      FAILED
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-2xl font-extrabold text-white font-mono">
                        ₹{payment.amount.toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs text-slate-400">{payment.planName || 'Pro Subscription'}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-semibold text-slate-300">{payment.method}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Retry Count: {payment.retryCount}</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Failure Reason:</span>
                    <span className="font-semibold text-rose-400">{payment.failureReason}</span>
                  </div>
                </div>

                {/* Customer Profile */}
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-400" />
                      Customer Profile & Loyalty
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {customer.customerSegment}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-lg font-bold text-white">{customer.name}</div>
                      <div className="text-xs text-slate-400">{customer.email}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        ₹{customer.lifetimeValue.toLocaleString('en-IN')} LTV
                      </div>
                      <div className="text-[10px] text-slate-400">{customer.subscriptionAgeMonths} months tenure</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Optimal Liquidity Window:</span>
                    <span className="font-semibold text-blue-400 font-mono">
                      {customerContext.optimalPaymentWindow} IST
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Multi-Agent Deep-Dive Diagnostics */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-[#0c1626] border border-blue-500/30 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Multi-Agent Investigation Synthesis
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">AI Confidence:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {(diagnosis.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Diagnosis */}
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      1. Root Cause Diagnosis
                    </div>
                    <div className="text-xs font-bold text-white mb-1">{diagnosis.rootCause}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {diagnosis.explanation}
                    </p>
                  </div>

                  {/* Prediction */}
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      2. Recovery Prediction
                    </div>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-xl font-mono font-extrabold text-emerald-400">
                        {(prediction.recoveryProbability * 100).toFixed(0)}%
                      </span>
                      <span className="text-[10px] text-slate-400">
                        (Exp. ₹{prediction.expectedRecoveryValue.toLocaleString('en-IN')})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Churn Risk: <strong className="text-emerald-400">{prediction.churnRisk}</strong> | Priority: <strong className="text-blue-400">{prediction.priority}</strong>
                    </div>
                  </div>

                  {/* Customer Context */}
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      3. Customer Behavior Context
                    </div>
                    <div className="text-xs font-semibold text-slate-200 mb-1">
                      Prefers {customerContext.preferredPaymentMethod}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Historical success peaks at {customerContext.optimalPaymentWindow}. Prior recovery via {customerContext.previousSuccessfulRecovery} succeeded.
                    </p>
                  </div>
                </div>
              </div>

              {/* Row 3: Ranked Strategy Comparison */}
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      Evaluated Recovery Strategies
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Comparing recovery yields based on customer channel responsiveness
                    </p>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {strategy.alternativeActions.length} Options Analyzed
                  </span>
                </div>

                <div className="space-y-2">
                  {strategy.alternativeActions.map((opt, idx) => {
                    const isSelected = (selectedStrategyAction || strategy.recommendedAction) === opt.action;
                    const isTop = idx === 0;

                    return (
                      <div
                        key={opt.action}
                        onClick={() => setSelectedStrategyAction(opt.action)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-blue-950/40 border-blue-500/60 shadow-md shadow-blue-500/10'
                            : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/50'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {isTop && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                                Recommended
                              </span>
                            )}
                            <span className="text-xs font-bold text-white">{opt.label}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 max-w-xl">{opt.reasoning}</p>
                        </div>

                        <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                          <div className="text-right">
                            <div className="text-xs font-mono font-bold text-emerald-400">
                              {(opt.recoveryProbability * 100).toFixed(0)}% Probability
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              Exp: ₹{opt.expectedValue.toLocaleString('en-IN')}
                            </div>
                          </div>

                          <input
                            type="radio"
                            name="strategySelect"
                            checked={isSelected}
                            onChange={() => setSelectedStrategyAction(opt.action)}
                            className="w-4 h-4 text-blue-600 bg-slate-800 border-slate-700 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Merchant Guardrail Check */}
              <div className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
                guardrail.status === 'APPROVED'
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : guardrail.status === 'HUMAN_APPROVAL_REQUIRED'
                  ? 'bg-amber-950/20 border-amber-500/30'
                  : 'bg-rose-950/20 border-rose-500/30'
              }`}>
                <div className="shrink-0 mt-0.5">
                  {guardrail.status === 'APPROVED' ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  ) : guardrail.status === 'HUMAN_APPROVAL_REQUIRED' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Lock className="w-5 h-5 text-rose-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Merchant Guardrail Validation:
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      guardrail.status === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : guardrail.status === 'HUMAN_APPROVAL_REQUIRED'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}>
                      {guardrail.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{guardrail.reason}</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer Controls */}
        {!isExecutingLive && (
          <div className="p-4 sm:p-6 border-t border-slate-800 bg-[#070d18] flex flex-wrap items-center justify-between gap-3 sticky bottom-0 z-10">
            <div className="flex items-center gap-2">
              <button
                onClick={closeInvestigation}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
              >
                Close
              </button>

              <button
                onClick={handlePreviewCustomer}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold transition-all"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Preview Customer Phone & Checkout</span>
              </button>

              {requiresApproval && (
                <button
                  onClick={() =>
                    void approveHumanReview(activeCase.id).catch((err) =>
                      console.warn('Approval failed:', err)
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all"
                >
                  Approve High-Value Override
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isRecovered ? (
                <button
                  onClick={handleExecute}
                  disabled={isBlocked}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all hover:scale-105 active:scale-95"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  <span>APPROVE & EXECUTE RECOVERY</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/30">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Recovery Successfully Settled</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
