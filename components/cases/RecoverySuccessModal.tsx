'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle, Sparkles, ArrowRight, Zap, ShieldCheck, X } from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function RecoverySuccessModal() {
  const { recentRecoveredCase, dismissCelebration, environment } = useRecovery();

  useEffect(() => {
    if (recentRecoveredCase && typeof window !== 'undefined') {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#0c8ce9', '#10b981', '#3b82f6', '#34d399', '#f59e0b'],
        });
      } catch (err) {
        console.warn('Confetti skipped:', err);
      }
    }
  }, [recentRecoveredCase]);

  if (!recentRecoveredCase) return null;

  const { caseObj } = recentRecoveredCase;
  const isDemo = environment === 'TEST' || caseObj.isDemoCase;
  const formattedAmount = `₹${caseObj.payment.amount.toLocaleString('en-IN')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-gradient-to-b from-slate-900 via-[#0a1424] to-[#060c16] border-2 border-emerald-500/50 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative overflow-hidden text-center animate-slide-up">
        {/* Ambient Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close Icon */}
        <button
          onClick={dismissCelebration}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Success Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/30 mb-4 animate-bounce">
          <CheckCircle className="w-9 h-9 text-white stroke-[2.5]" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 fill-emerald-300" />
          <span>{isDemo ? 'DEMO RECOVERY SETTLED' : 'REVENUE SECURED (CONFIRMED)'}</span>
        </div>

        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-mono mb-1">
          {formattedAmount} RECOVERED
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 mb-6">
          Successfully recovered payment from <strong className="text-white">{caseObj.customer.name}</strong> for {caseObj.payment.planName || 'Active Plan'}.
        </p>

        {/* Summary Card */}
        <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 text-left space-y-3 mb-6">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
            <span className="text-slate-400">Strategy Executed:</span>
            <span className="font-semibold text-blue-400">
              {caseObj.strategy.recommendedAction.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
            <span className="text-slate-400">Settlement Verification:</span>
            <span className="font-mono font-semibold text-emerald-400">
              {isDemo ? 'Test Webhook payment.captured' : 'Razorpay Production Webhook Confirmed'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
            <span className="text-slate-400">AI Confidence Score:</span>
            <span className="font-mono font-semibold text-emerald-400">
              {(caseObj.strategy.confidence * 100).toFixed(0)}% (Accurate)
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Outcome Status:</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
              {isDemo ? 'SETTLED IN TEST STORE' : 'SETTLED TO MERCHANT BALANCE'}
            </span>
          </div>
        </div>

        {/* Learning Loop Note */}
        <div className="text-[11px] text-slate-400 bg-blue-950/30 border border-blue-500/20 rounded-xl p-2.5 mb-6 flex items-center justify-center gap-2">
          <Zap className="w-3.5 h-3.5 text-blue-400" />
          <span>Recorded in strategy outcomes: Reinforced weight for {caseObj.customer.customerSegment}.</span>
        </div>

        {/* Action Button */}
        <button
          onClick={dismissCelebration}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-sm shadow-xl shadow-emerald-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          Return to Dashboard & Continue
        </button>
      </div>
    </div>
  );
}
