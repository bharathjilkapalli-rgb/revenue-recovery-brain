'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Sliders,
  CheckCircle2,
  Save,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';
import { RecoveryAction } from '@/types';

const ALL_ACTIONS: { action: RecoveryAction; label: string; desc: string }[] = [
  { action: 'SEND_PAYMENT_LINK', label: 'Conversational UPI & Payment Links', desc: 'Dispatch 1-click Razorpay dynamic links via WhatsApp & SMS.' },
  { action: 'SMART_RETRY_NOW', label: 'Immediate Gateway Route Retries', desc: 'Failover to secondary banking switches for transient drop-offs.' },
  { action: 'RETRY_AT_OPTIMAL_TIME', label: 'Liquidity Window Scheduled Retries', desc: 'Target auto-debit retries during customer salary credit windows.' },
  { action: 'SUGGEST_ALTERNATE_PAYMENT_METHOD', label: 'Payment Method Migration / Card Update', desc: 'Allow customers to attach replacement card or migrate to UPI AutoPay.' },
  { action: 'OFFER_PLAN_DOWNGRADE', label: 'Flexible Billing Downgrades', desc: 'Offer quarterly billing or plan retention incentives for at-risk customers.' },
  { action: 'ESCALATE_TO_HUMAN', label: 'VIP Human Manager Escalation', desc: 'Direct high-impact enterprise invoices to dedicated merchant account reps.' },
];

export function PolicyEditor() {
  const { policy, updatePolicy } = useRecovery();
  const [localPolicy, setLocalPolicy] = useState(policy);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Simulator state
  const [simAmount, setSimAmount] = useState<number>(4999);
  const [simAction, setSimAction] = useState<RecoveryAction>('SEND_PAYMENT_LINK');
  const [simRetries, setSimRetries] = useState<number>(1);

  const handleToggleAction = (act: RecoveryAction) => {
    const current = localPolicy.allowedActions;
    const updated = current.includes(act)
      ? current.filter(a => a !== act)
      : [...current, act];
    setLocalPolicy({ ...localPolicy, allowedActions: updated });
  };

  const handleSave = async () => {
    setSaveError(null);
    try {
      await updatePolicy(localPolicy);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      // e.g. a viewer-role session hitting the admin-only policy endpoint
      setSaveError(err instanceof Error ? err.message : 'Could not save policies.');
    }
  };

  // Test Guardrail Simulator calculation
  let simStatus: 'APPROVED' | 'BLOCKED' | 'HUMAN_APPROVAL_REQUIRED' = 'APPROVED';
  let simReason = 'Complies with all merchant guardrails.';

  if (!localPolicy.allowedActions.includes(simAction)) {
    simStatus = 'BLOCKED';
    simReason = `Strategy "${simAction}" is explicitly disabled in merchant policy settings.`;
  } else if ((simAction === 'SMART_RETRY_NOW' || simAction === 'RETRY_AT_OPTIMAL_TIME') && simRetries >= localPolicy.maximumRetryAttempts) {
    simStatus = 'BLOCKED';
    simReason = `Exceeds max automatic retries (${localPolicy.maximumRetryAttempts} attempts limit reached).`;
  } else if (simAmount >= localPolicy.highValueApprovalThreshold) {
    simStatus = 'HUMAN_APPROVAL_REQUIRED';
    simReason = `Amount ₹${simAmount.toLocaleString('en-IN')} exceeds high-value threshold (₹${localPolicy.highValueApprovalThreshold.toLocaleString('en-IN')}).`;
  } else if (simAmount > localPolicy.automaticRecoveryLimit) {
    simStatus = 'HUMAN_APPROVAL_REQUIRED';
    simReason = `Amount exceeds autonomous execution ceiling (₹${localPolicy.automaticRecoveryLimit.toLocaleString('en-IN')}).`;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Policy Configuration Form */}
      <div className="fintech-card rounded-2xl p-6 border border-slate-800 shadow-xl lg:col-span-2 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Merchant Safety & Guardrail Policies</h3>
              <p className="text-xs text-slate-400">
                Define the autonomous decision boundaries for all 6 AI recovery agents
              </p>
            </div>
          </div>

          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 hover:to-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all"
          >
            {savedSuccess ? <CheckCircle2 className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
            <span>{savedSuccess ? 'Policies Saved & Applied!' : 'Save Policies'}</span>
          </button>
        </div>

        {saveError && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {saveError}
          </div>
        )}

        {/* Sliders & Thresholds */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Max Retries */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">Max Automatic Retries</span>
              <span className="font-mono text-sm font-bold text-blue-400">
                {localPolicy.maximumRetryAttempts} attempts
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={localPolicy.maximumRetryAttempts}
              onChange={(e) => setLocalPolicy({ ...localPolicy, maximumRetryAttempts: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>1 (Strict)</span>
              <span>3 (Default)</span>
              <span>5 (Aggressive)</span>
            </div>
          </div>

          {/* Max Customer Contacts */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">Max Customer Messages</span>
              <span className="font-mono text-sm font-bold text-blue-400">
                {localPolicy.maximumContactAttempts} messages / 48h
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={localPolicy.maximumContactAttempts}
              onChange={(e) => setLocalPolicy({ ...localPolicy, maximumContactAttempts: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>1</span>
              <span>3 (Optimal)</span>
              <span>5</span>
            </div>
          </div>

          {/* High-Value Approval Threshold */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">High-Value Approval Threshold</span>
              <span className="font-mono text-sm font-bold text-amber-400">
                ₹{localPolicy.highValueApprovalThreshold.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              type="range"
              min="10000"
              max="100000"
              step="5000"
              value={localPolicy.highValueApprovalThreshold}
              onChange={(e) => setLocalPolicy({ ...localPolicy, highValueApprovalThreshold: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <p className="text-[10px] text-slate-400">
              Transactions exceeding this ceiling require explicit human manager sign-off.
            </p>
          </div>

          {/* Automatic Recovery Limit */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">Autonomous Recovery Limit</span>
              <span className="font-mono text-sm font-bold text-emerald-400">
                ₹{localPolicy.automaticRecoveryLimit.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              type="range"
              min="20000"
              max="150000"
              step="10000"
              value={localPolicy.automaticRecoveryLimit}
              onChange={(e) => setLocalPolicy({ ...localPolicy, automaticRecoveryLimit: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <p className="text-[10px] text-slate-400">
              Maximum total volume the autonomous agents can recover without batch review.
            </p>
          </div>
        </div>

        {/* Action Whitelist Toggles */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">
            Permitted AI Recovery Channels
          </h4>
          <div className="space-y-2.5">
            {ALL_ACTIONS.map((act) => {
              const isEnabled = localPolicy.allowedActions.includes(act.action);

              return (
                <div
                  key={act.action}
                  onClick={() => handleToggleAction(act.action)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isEnabled
                      ? 'bg-slate-900 border-slate-700'
                      : 'bg-slate-950/60 border-slate-800 opacity-60'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      {act.label}
                      {isEnabled ? (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/20 text-emerald-300 font-mono">
                          ENABLED
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-rose-500/20 text-rose-300 font-mono">
                          DISABLED
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{act.desc}</p>
                  </div>

                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={() => handleToggleAction(act.action)}
                    className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 focus:ring-blue-500"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Policy Simulation Sandbox */}
      <div className="fintech-card rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
            <Sliders className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Guardrail Sandbox Simulator</h3>
              <p className="text-xs text-slate-400">Test policy decisions in real time</p>
            </div>
          </div>

          <div className="space-y-4 mt-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Simulated Transaction Amount (₹)
              </label>
              <input
                type="number"
                value={simAmount}
                onChange={(e) => setSimAmount(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Candidate Recovery Strategy
              </label>
              <select
                value={simAction}
                onChange={(e) => setSimAction(e.target.value as RecoveryAction)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {ALL_ACTIONS.map(a => (
                  <option key={a.action} value={a.action}>{a.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Previous Retry Attempts
              </label>
              <input
                type="number"
                min="0"
                max="5"
                value={simRetries}
                onChange={(e) => setSimRetries(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Guardrail Output Outcome Box */}
        <div className={`p-4 rounded-xl border space-y-2 ${
          simStatus === 'APPROVED'
            ? 'bg-emerald-950/30 border-emerald-500/40'
            : simStatus === 'HUMAN_APPROVAL_REQUIRED'
            ? 'bg-amber-950/30 border-amber-500/40'
            : 'bg-rose-950/30 border-rose-500/40'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Guardrail Decision:
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              simStatus === 'APPROVED'
                ? 'bg-emerald-500/20 text-emerald-300'
                : simStatus === 'HUMAN_APPROVAL_REQUIRED'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-rose-500/20 text-rose-300'
            }`}>
              {simStatus}
            </span>
          </div>
          <p className="text-xs text-slate-200">{simReason}</p>
        </div>
      </div>
    </div>
  );
}
