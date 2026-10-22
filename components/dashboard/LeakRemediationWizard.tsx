'use client';

import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Users,
  ShieldCheck,
  Zap,
  TrendingUp,
  CreditCard,
  Send,
  Loader2,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function LeakRemediationWizard() {
  const { isLeakWizardOpen, closeLeakWizard, revenueLeaks, activeLeakId, fixRevenueLeak } = useRecovery();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);

  if (!isLeakWizardOpen) return null;

  const targetLeak = revenueLeaks.find(l => l.id === activeLeakId) || revenueLeaks[0];
  if (!targetLeak) return null;

  const handleFinishDispatch = () => {
    setIsDispatching(true);
    setTimeout(() => {
      setIsDispatching(false);
      fixRevenueLeak(targetLeak.id);
      closeLeakWizard();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#09111e] border-2 border-amber-500/50 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between max-h-[92vh] animate-slide-up">
        {/* Ambient Amber Glow */}
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                SYSTEMIC LEAK REMEDIATION WIZARD
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                  STEP {currentStep}/4
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {targetLeak.title}
              </p>
            </div>
          </div>

          <button
            onClick={closeLeakWizard}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="flex items-center gap-2 my-4">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`flex-1 h-1.5 rounded-full transition-all ${
                step === currentStep
                  ? 'bg-amber-400 shadow-md shadow-amber-400/50'
                  : step < currentStep
                  ? 'bg-emerald-500'
                  : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="py-2 space-y-4 overflow-y-auto flex-1">
          {currentStep === 1 && (
            /* Step 1: Telemetry Audit */
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Step 1: Telemetry & Failure Cluster Analysis
                </div>
                <div className="text-lg font-bold text-white">{targetLeak.title}</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {targetLeak.primaryCause}
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-400">Total GMV at Risk:</div>
                    <div className="text-xl font-mono font-bold text-rose-400">
                      ₹{targetLeak.potentialRevenueAtRisk.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Predicted AI Recoverable:</div>
                    <div className="text-xl font-mono font-bold text-emerald-400">
                      ₹{targetLeak.predictedRecoverable.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-950/20 border border-blue-500/30 text-xs text-slate-300">
                💡 <strong>Diagnosis Agent Insight:</strong> This failure pattern is non-credit related. Initiating proactive customer channel outreach will recover up to 85% of affected subscriptions before month-end grace period expires.
              </div>
            </div>
          )}

          {currentStep === 2 && (
            /* Step 2: Cohort Segmentation */
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Step 2: Impacted Subscriber Cohort</span>
                  <span className="text-blue-400 font-mono">{targetLeak.affectedCustomersCount} Accounts</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="text-slate-300">High-Value Enterprise Accounts (&gt;₹10k/mo)</span>
                    <span className="font-mono font-bold text-emerald-400">42 accounts (₹1.45L)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="text-slate-300">Loyal Multi-Month Subscribers (&gt;6 months)</span>
                    <span className="font-mono font-bold text-blue-400">112 accounts (₹1.15L)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="text-slate-300">New Growth Tier Accounts (&lt;3 months)</span>
                    <span className="font-mono font-bold text-slate-300">33 accounts (₹25k)</span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-400">
                Segmented recovery ensures high-value subscribers receive priority white-glove communication with 1-click tokenized migration.
              </div>
            </div>
          )}

          {currentStep === 3 && (
            /* Step 3: Mitigation Strategy Selection */
            <div className="space-y-3 animate-fade-in">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Step 3: Select Autonomous Remediation Playbook
              </div>

              <div className="space-y-2">
                <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/60 cursor-pointer space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      1-Click Razorpay UPI AutoPay Migration Link (Recommended)
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      89% YIELD
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Dispatches personalized WhatsApp & SMS link allowing subscriber to bind UPI mandate in 10 seconds.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer space-y-1 opacity-70">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">
                      Standard Email Card Replacement Notification
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                      44% YIELD
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Sends standard automated billing email asking customer to log in to dashboard.
                  </p>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            /* Step 4: Guardrail Check & Dispatch */
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/40 space-y-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Merchant Guardrail Compliance: APPROVED
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The proposed batch playbook complies with all merchant messaging frequency limits (1 message/subscriber) and autonomous volume caps.
                </p>
                <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs font-mono text-emerald-300">
                  <span>Batch Size: {targetLeak.affectedCustomersCount} accounts</span>
                  <span>Est. Revenue Yield: ₹{targetLeak.predictedRecoverable.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {isDispatching && (
                <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/40 flex items-center gap-2.5 text-xs text-blue-300 font-mono">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Dispatching {targetLeak.affectedCustomersCount} dynamic migration links...</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
            disabled={currentStep === 1 || isDispatching}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={closeLeakWizard}
              className="px-3.5 py-2 rounded-xl text-slate-400 hover:text-slate-200 text-xs font-medium transition-colors"
            >
              Cancel
            </button>

            {currentStep < 4 ? (
              <button
                onClick={() => setCurrentStep(prev => prev + 1)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 transition-all"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleFinishDispatch}
                disabled={isDispatching}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:opacity-50 text-slate-950 font-extrabold text-xs shadow-xl shadow-emerald-500/25 transition-all hover:scale-105"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                <span>Dispatch Batch Remediation ({targetLeak.affectedCustomersCount} Accounts)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
