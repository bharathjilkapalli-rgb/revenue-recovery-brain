'use client';

import React, { useState } from 'react';
import {
  Search,
  Sparkles,
  Zap,
  Play,
  HelpCircle,
  FileText,
  Link as LinkIcon,
  LogOut,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function Navbar() {
  const {
    environment,
    setEnvironment,
    metrics,
    bulkExecuteHighProbability,
    openInvestigation,
    openSimulator,
    openTour,
    openConnectionModal,
    openAuditModal,
    runGoldenDemoScenario,
    cases,
    session,
    signOut,
  } = useRecovery();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const filtered = searchQuery.trim()
    ? cases.filter(
        c =>
          c.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.paymentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.payment.failureReason.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5)
    : [];

  return (
    <header className="h-16 border-b border-slate-800/80 bg-[#080e1a]/95 backdrop-blur-md sticky top-0 z-20 px-6 flex items-center justify-between">
      {/* Merchant Context & Mode Indicator */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-blue-400">
            RZP
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">
                {session?.organizationName ?? 'Workspace'}
              </span>
              {/* Interactive Mode Toggle */}
              <button
                onClick={() => setEnvironment(environment === 'TEST' ? 'LIVE' : 'TEST')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border transition-all ${
                  environment === 'TEST'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                }`}
                title="Click to switch between Test Mode and Live Production Mode"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${environment === 'TEST' ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
                <span>{environment === 'TEST' ? 'TEST MODE' : 'LIVE MODE'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">Razorpay Revenue Recovery Brain</p>
          </div>
        </div>

        {/* Connection & Webhook Health Status */}
        <button
          onClick={openConnectionModal}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 font-medium transition-colors"
          title="Configure Razorpay Credentials & Webhook Endpoint"
        >
          <LinkIcon className="w-3 h-3 text-blue-400" />
          <span>Webhook: <strong className="text-emerald-400">Healthy</strong></span>
        </button>

        {/* Live Ticker Metric */}
        <div className="hidden 2xl:flex items-center gap-4 pl-4 border-l border-slate-800 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">At Risk:</span>
            <span className="font-semibold text-rose-400 font-mono">₹{metrics.revenueAtRisk.toLocaleString('en-IN')}</span>
          </div>
          <div className="h-3 w-px bg-slate-800" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">AI Recoverable:</span>
            <span className="font-semibold text-blue-400 font-mono">₹{metrics.predictedRecoverable.toLocaleString('en-IN')}</span>
          </div>
          <div className="h-3 w-px bg-slate-800" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Recovered:</span>
            <span className="font-semibold text-emerald-400 font-mono">
              ₹{metrics.recoveredRevenue.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Action Controls & Search */}
      <div className="flex items-center gap-2">
        {/* Search Input with quick dropdown */}
        <div className="relative hidden lg:block">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search customer, ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearching(true);
              }}
              onBlur={() => setTimeout(() => setIsSearching(false), 200)}
              className="bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 w-44 transition-all"
            />
          </div>

          {isSearching && filtered.length > 0 && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 p-2 space-y-1">
              <div className="text-[10px] font-semibold text-slate-400 px-2 py-1 uppercase tracking-wider">
                Matching Database Records
              </div>
              {filtered.map(c => (
                <button
                  key={c.id}
                  onClick={() => {
                    openInvestigation(c.id);
                    setSearchQuery('');
                    setIsSearching(false);
                  }}
                  className="w-full text-left p-2 rounded-lg hover:bg-slate-800 flex items-center justify-between transition-colors group"
                >
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-blue-400">
                      {c.customer.name}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {c.payment.failureReason} • {c.payment.method}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold font-mono text-emerald-400">
                      ₹{c.payment.amount.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] text-blue-400 font-semibold">
                      {(c.prediction.recoveryProbability * 100).toFixed(0)}% Prob
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Audit Logs Drawer Button */}
        <button
          onClick={openAuditModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium transition-colors"
          title="Open Immutable Audit Logs"
        >
          <FileText className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden xl:inline">Audit Logs</span>
        </button>

        {/* Guided Story Tour */}
        <button
          onClick={openTour}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-xs font-semibold transition-all shadow-sm"
        >
          <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">Story Tour</span>
        </button>

        {/* Test Event Simulator */}
        <button
          onClick={openSimulator}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition-all shadow-sm"
        >
          <Play className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Simulate Event</span>
        </button>

        {/* Golden Demo Shortcut: Rahul S. */}
        <button
          onClick={runGoldenDemoScenario}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-semibold transition-all shadow-sm"
          title="Trigger Golden Demo Scenario (Rahul S. ₹4,999)"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden md:inline">Demo: Rahul S.</span>
        </button>

        {/* Batch Auto-Recover Button */}
        <button
          onClick={() => void bulkExecuteHighProbability().catch(() => {})}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 hover:to-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all hover:scale-105"
        >
          <Zap className="w-3.5 h-3.5 fill-white" />
          <span>Auto-Recover Ready</span>
        </button>

        {/* Session */}
        <button
          onClick={() => void signOut()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700/70 text-slate-300 border border-slate-700 text-xs font-semibold transition-all"
          title={`Signed in as ${session?.userEmail ?? 'unknown'} — click to sign out`}
        >
          <LogOut className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden lg:inline">{session?.userName ?? 'Sign out'}</span>
        </button>
      </div>
    </header>
  );
}
