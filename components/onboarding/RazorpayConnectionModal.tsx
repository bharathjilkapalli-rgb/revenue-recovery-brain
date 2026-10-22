'use client';

import React, { useState } from 'react';
import {
  X,
  Link as LinkIcon,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Zap,
  Globe,
  Key,
  Lock,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function RazorpayConnectionModal() {
  const { isConnectionModalOpen, closeConnectionModal, environment, setEnvironment } = useRecovery();
  const [copied, setCopied] = useState(false);

  if (!isConnectionModalOpen) return null;

  const webhookUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/razorpay` : 'https://your-domain.com/api/webhooks/razorpay';

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#09111e] border-2 border-blue-500/50 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <LinkIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                RAZORPAY INTEGRATION & WEBHOOKS
              </h3>
              <p className="text-xs text-slate-400">
                Connect your merchant account to stream real payment failure and capture webhooks
              </p>
            </div>
          </div>

          <button
            onClick={closeConnectionModal}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="my-5 space-y-4">
          {/* Environment Mode Switch */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Selected Operating Environment
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setEnvironment('TEST')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  environment === 'TEST'
                    ? 'bg-blue-950/60 border-blue-500 text-white shadow-md'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5 mb-0.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>TEST / SANDBOX MODE</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Deterministic demo scenarios, sandbox links & mock telemetry.
                </div>
              </button>

              <button
                onClick={() => setEnvironment('LIVE')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  environment === 'LIVE'
                    ? 'bg-emerald-950/60 border-emerald-500 text-white shadow-md'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5 mb-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>LIVE PRODUCTION MODE</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Consumes real Razorpay webhooks. Zero fake numbers.
                </div>
              </button>
            </div>
          </div>

          {/* Webhook Endpoint Box */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-400" />
                Your Razorpay Webhook URL
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">POST ONLY</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={webhookUrl}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-300 select-all"
              />
              <button
                onClick={handleCopyWebhook}
                className="px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-400">
              Configure this in your Razorpay Dashboard &rarr; Settings &rarr; Webhooks. Subscribe to <strong className="text-slate-300 font-mono">payment.failed</strong>, <strong className="text-slate-300 font-mono">payment.captured</strong>, and <strong className="text-slate-300 font-mono">payment_link.paid</strong>.
            </p>
          </div>

          {/* Security & Credentials Notice */}
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs text-slate-300">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              Server-Side Secret Isolation
            </div>
            <p className="text-[11px] text-slate-400">
              Credentials (<code className="text-slate-300">RAZORPAY_KEY_ID</code>, <code className="text-slate-300">RAZORPAY_KEY_SECRET</code>, <code className="text-slate-300">RAZORPAY_WEBHOOK_SECRET</code>) are stored exclusively in environment variables and never exposed to the client bundle.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={closeConnectionModal}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
