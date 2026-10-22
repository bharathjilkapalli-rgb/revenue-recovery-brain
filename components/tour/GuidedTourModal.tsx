'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  ShieldAlert,
  Cpu,
  CheckCircle2,
  TrendingUp,
  UserCheck,
  Zap,
  PhoneCall,
  RotateCcw,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

const TOUR_STEPS = [
  {
    step: 1,
    title: '1. The Problem: The Hidden Revenue Leak',
    badge: 'PROBLEM STATEMENT',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    description:
      'Businesses lose massive revenue not just because payments fail, but because traditional systems treat every failed transaction the same way: "Retry in 24 hours → Send generic reminder". This crude approach causes soft churn, spam complaints, and only recovers ~52% of revenue.',
    highlights: [
      'Unresolved failed payments cause silent subscriber churn',
      'Blind retry logic harms customer goodwill & bank health',
      'One-size-fits-all workflows ignore customer payment rails & liquidity timing',
    ],
    actionLabel: 'Discover Multi-Agent Telemetry →',
  },
  {
    step: 2,
    title: '2. The Discovery: Multi-Agent AI Telemetry',
    badge: 'AI AUDIT & CLASSIFICATION',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    description:
      'Instead of blind rules, Revenue Recovery Brain runs 6 specialized agents concurrently. In milliseconds, it audits transaction telemetry, issuer switch degradation, and historical customer lifetime value.',
    highlights: [
      'Calculates dynamic probability-weighted recoverable yield',
      'Identifies transient bank downtime vs soft churn vs card expiry',
      'Transparent mathematical explainability for every metric',
    ],
    actionLabel: 'Examine Case Triage →',
  },
  {
    step: 3,
    title: '3. Multi-Agent Reasoning: Rahul S. (₹4,999)',
    badge: 'DEEP-DIVE INVESTIGATION',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    description:
      'Consider Rahul S., an 18-month loyal subscriber whose ₹4,999 payment failed for "Insufficient Funds". A generic system would retry blindly in 24 hours. The Brain investigates deeper:',
    highlights: [
      'Diagnosis: Salary cycle liquidity mismatch (not churn)',
      'Customer Habit: Preferred rail is UPI; active 7 PM - 10 PM IST',
      'Prediction: 89% recovery probability (₹4,449 expected yield)',
    ],
    actionLabel: 'Compare Recovery Strategies →',
  },
  {
    step: 4,
    title: '4. Strategy Decision & Guardrail Safety',
    badge: 'DECISION ENGINE',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    description:
      'The Strategy Agent compares 4 distinct options (Immediate Retry 45%, Auto-Debit at 8 PM 71%, Conversational UPI Link 89%). It selects the UPI Link at 8:15 PM, and the Guardrail Agent verifies compliance with merchant retry caps.',
    highlights: [
      'Candidate strategies ranked by yield & churn risk',
      'Guardrail check passed (within ₹45k threshold & retry limit)',
      'Deterministic enterprise safety boundaries strictly enforced',
    ],
    actionLabel: 'Preview Customer Experience →',
  },
  {
    step: 5,
    title: '5. Interactive Customer Recovery Experience',
    badge: 'DISPATCH & CHECKOUT',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    description:
      'The Execution Agent generates a dynamic Razorpay link (https://rzp.io/i/rec_...) and delivers a polite WhatsApp notification. The customer taps the link, opens Razorpay 1-Click Checkout, and completes payment in under 60 seconds.',
    highlights: [
      'Personalized WhatsApp & SMS notification copy',
      'Instant Razorpay 1-Click UPI & Card modal',
      'Real-time webhook callback to merchant dashboard',
    ],
    actionLabel: 'Witness Fund Settlement →',
  },
  {
    step: 6,
    title: '6. The Settlement & Closed-Loop Learning',
    badge: 'WOW MOMENT & LEARNING',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    description:
      'The payment settles instantly into merchant balance (₹4,999 RECOVERED). The Learning Loop immediately updates strategy weights, reinforcing UPI conversational links for similar subscriber profiles.',
    highlights: [
      'Live metric counter increments in real-time from database records',
      'Closed-loop engine records actual outcome into strategy performance',
      'Merchant revenue recovered with 0 manual effort',
    ],
    actionLabel: 'Try Live Simulator & Demo Case!',
  },
];

export function GuidedTourModal() {
  const { isTourOpen, closeTour, openInvestigation, cases, openSimulator } = useRecovery();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  if (!isTourOpen) return null;

  const currentStep = TOUR_STEPS[currentStepIndex];
  const isLast = currentStepIndex === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      closeTour();
      const rahul = cases.find(c => c.customer.name.includes('Rahul') || c.payment.amount === 4999);
      if (rahul) openInvestigation(rahul.id);
    } else {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setCurrentStepIndex(prev => Math.max(0, prev - 1));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#09111e] border-2 border-blue-500/60 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between animate-slide-up">
        {/* Glow */}
        <div className="absolute -top-20 -right-20 w-60 h-60 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/40">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                GUIDED PRODUCT WORKFLOW & STORY TOUR
              </h3>
              <p className="text-xs text-slate-400">
                How Revenue Recovery Brain autonomously turns lost GMV into recovered funds
              </p>
            </div>
          </div>

          <button
            onClick={closeTour}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress Indicators */}
        <div className="flex items-center justify-between gap-2 my-5">
          {TOUR_STEPS.map((s, idx) => (
            <div
              key={s.step}
              onClick={() => setCurrentStepIndex(idx)}
              className={`flex-1 h-1.5 rounded-full transition-all cursor-pointer ${
                idx === currentStepIndex
                  ? 'bg-blue-500 shadow-md shadow-blue-500/50'
                  : idx < currentStepIndex
                  ? 'bg-emerald-500'
                  : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Body Content */}
        <div className="space-y-4 my-2">
          <div className="flex items-center justify-between">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border uppercase tracking-wider ${currentStep.badgeColor}`}>
              {currentStep.badge}
            </span>
            <span className="text-xs font-mono text-slate-400">
              Step <strong className="text-white">{currentStep.step}</strong> of {TOUR_STEPS.length}
            </span>
          </div>

          <h2 className="text-xl font-bold text-white">
            {currentStep.title}
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {currentStep.description}
          </p>

          {/* Highlights checklist */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Key Value Highlights:
            </div>
            {currentStep.highlights.map((h, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="pt-5 border-t border-slate-800 flex items-center justify-between gap-3 mt-4">
          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={closeTour}
              className="px-3.5 py-2 rounded-xl text-slate-400 hover:text-slate-200 text-xs font-medium transition-colors"
            >
              Exit Tour
            </button>

            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 hover:to-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all hover:scale-105"
            >
              <span>{currentStep.actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
