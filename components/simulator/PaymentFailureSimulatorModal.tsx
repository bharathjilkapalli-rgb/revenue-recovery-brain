'use client';

import React, { useState } from 'react';
import {
  X,
  Play,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';
import { TEST_SCENARIOS, TestScenario } from '@/lib/test/scenarios';
import { PaymentMethod, FailureReason, CustomerSegment } from '@/types';

export function PaymentFailureSimulatorModal() {
  const {
    isSimulatorOpen,
    closeSimulator,
    simulateNewPaymentFailure,
    openInvestigation,
    environment,
  } = useRecovery();

  const [selectedScenario, setSelectedScenario] = useState<TestScenario>(TEST_SCENARIOS[0]);
  const [customName, setCustomName] = useState(TEST_SCENARIOS[0].customerName);
  const [customAmount, setCustomAmount] = useState(TEST_SCENARIOS[0].amount);
  const [customMethod, setCustomMethod] = useState<PaymentMethod>(TEST_SCENARIOS[0].paymentMethod);
  const [customReason, setCustomReason] = useState<FailureReason>(TEST_SCENARIOS[0].failureReason);
  const [customSegment, setCustomSegment] = useState<CustomerSegment>(TEST_SCENARIOS[0].segment);

  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedCaseId, setSimulatedCaseId] = useState<string | null>(null);

  if (!isSimulatorOpen) return null;

  const handleSelectScenario = (sc: TestScenario) => {
    setSelectedScenario(sc);
    setCustomName(sc.customerName);
    setCustomAmount(sc.amount);
    setCustomMethod(sc.paymentMethod);
    setCustomReason(sc.failureReason);
    setCustomSegment(sc.segment);
    setSimulatedCaseId(null);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setSimulatedCaseId(null);
    window.setTimeout(() => void runSimulation(), 700);
  };

  const runSimulation = async () => {
    try {
      const createdCase = await simulateNewPaymentFailure({
        customerName: customName,
        amount: Number(customAmount),
        failureReason: customReason,
        paymentMethod: customMethod,
        segment: customSegment,
      });
      setSimulatedCaseId(createdCase.id);
    } catch {
      setSimulatedCaseId(null);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#09111e] border-2 border-emerald-500/50 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between max-h-[92vh] overflow-y-auto animate-slide-up">
        {/* Ambient Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Play className="w-5 h-5 fill-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  PAYMENT FAILURE WEBHOOK SIMULATOR
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  TEST / SANDBOX
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Inject deterministic payment failure events to evaluate multi-agent reasoning
              </p>
            </div>
          </div>

          <button
            onClick={closeSimulator}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scenario Selection Grid */}
        <div className="my-4 space-y-3">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Choose a Controlled Test Scenario
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TEST_SCENARIOS.map((sc) => {
              const isSelected = selectedScenario.id === sc.id;

              return (
                <button
                  key={sc.id}
                  onClick={() => handleSelectScenario(sc)}
                  className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500 shadow-md shadow-blue-500/20 text-white'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className="font-bold text-blue-400">{sc.badge}</span>
                    <span className="text-emerald-400 font-bold">₹{sc.amount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-100 truncate">{sc.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{sc.failureReason} • {sc.paymentMethod}</div>
                </button>
              );
            })}
          </div>

          {/* Scenario Details Box */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">Expected Policy & Agent Outcome:</span>
              <span className="font-mono text-emerald-400 text-[11px]">
                {selectedScenario.expectedAction} ({selectedScenario.expectedGuardrailStatus})
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">{selectedScenario.whyItMatters}</p>
          </div>
        </div>

        {/* Action / Trigger */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 font-mono">
            Mode: <strong className="text-slate-400">{environment}</strong> • No real money moved
          </div>

          <div className="flex items-center gap-2">
            {simulatedCaseId && (
              <button
                onClick={() => {
                  closeSimulator();
                  openInvestigation(simulatedCaseId);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <span>Inspect Triaged Case</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              {isSimulating ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Intercepting Webhook...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Emit Test Webhook & Triage</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
