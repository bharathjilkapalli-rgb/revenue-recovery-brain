'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Loader2,
  Clock,
  Send,
  Link as LinkIcon,
  ShieldCheck,
  Zap,
  Sparkles,
} from 'lucide-react';
import { RecoveryCase } from '@/types';

interface LiveExecutionTimelineProps {
  caseObj: RecoveryCase;
  onComplete: () => void;
}

const TIMELINE_STEPS = [
  { id: 1, title: 'Diagnosis & Root Cause Verified', detail: 'Telemetry confirmed transient liquidity / failure profile.', delay: 500 },
  { id: 2, title: 'Dynamic Recovery Prediction Generated', detail: 'Calculated 89% recovery probability based on customer LTV.', delay: 1100 },
  { id: 3, title: 'Multi-Strategy Comparison Completed', detail: 'Selected optimal recovery rail and window.', delay: 1700 },
  { id: 4, title: 'Merchant Guardrail Policy Verified', detail: 'Passed retry caps and high-value threshold validation.', delay: 2300 },
  { id: 5, title: 'Razorpay Dynamic Payment Link Generated', detail: 'Generated secure shortlink: https://rzp.io/i/rec_9823', delay: 2900 },
  { id: 6, title: 'Personalized Message Dispatched', detail: 'Delivered via preferred channel (WhatsApp / SMS).', delay: 3600 },
  { id: 7, title: 'Customer Authorization & Settlement', detail: 'Customer authorized payment. Settled into merchant account.', delay: 4400 },
];

export function LiveExecutionTimeline({ caseObj, onComplete }: LiveExecutionTimelineProps) {
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  useEffect(() => {
    const timeouts: NodeJS.Timeout[] = [];

    TIMELINE_STEPS.forEach((step, idx) => {
      const t = setTimeout(() => {
        setActiveStepIndex(idx + 1);
        if (idx === TIMELINE_STEPS.length - 1) {
          setTimeout(() => {
            onComplete();
          }, 800);
        }
      }, step.delay);
      timeouts.push(t);
    });

    return () => timeouts.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className="p-6 bg-slate-950/90 rounded-2xl border border-blue-500/40 shadow-2xl">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <Zap className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              AUTONOMOUS EXECUTION WORKFLOW
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-mono">
                RUNNING
              </span>
            </h4>
            <p className="text-xs text-slate-400">
              Target: {caseObj.customer.name} (₹{caseObj.payment.amount.toLocaleString('en-IN')})
            </p>
          </div>
        </div>

        <div className="text-right font-mono text-xs text-slate-400">
          Step <strong className="text-blue-400">{Math.min(activeStepIndex, TIMELINE_STEPS.length)}</strong> of {TIMELINE_STEPS.length}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-900 h-2 rounded-full mb-6 overflow-hidden border border-slate-800">
        <div
          className="bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 h-full rounded-full transition-all duration-300"
          style={{ width: `${(activeStepIndex / TIMELINE_STEPS.length) * 100}%` }}
        />
      </div>

      {/* Steps List */}
      <div className="space-y-4">
        {TIMELINE_STEPS.map((step, idx) => {
          const isDone = activeStepIndex > idx;
          const isCurrent = activeStepIndex === idx;

          return (
            <div
              key={step.id}
              className={`flex items-start gap-3.5 transition-opacity duration-300 ${
                activeStepIndex >= idx ? 'opacity-100' : 'opacity-30'
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {isDone ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                ) : isCurrent ? (
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 text-xs font-mono">
                    {step.id}
                  </div>
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold ${
                      isDone ? 'text-emerald-300' : isCurrent ? 'text-blue-300' : 'text-slate-400'
                    }`}
                  >
                    {step.title}
                  </span>
                  {isDone && (
                    <span className="text-[10px] text-slate-500 font-mono">0.3s</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{step.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
