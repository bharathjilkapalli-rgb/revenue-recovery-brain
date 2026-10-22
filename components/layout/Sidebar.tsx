'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Inbox,
  Bot,
  Cpu,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

const NAV_ITEMS = [
  { href: '/', label: 'Recovery War Room', icon: LayoutDashboard, badge: 'Live' },
  { href: '/cases', label: 'Recovery Cases', icon: Inbox, badgeCount: true },
  { href: '/copilot', label: 'AI Recovery Copilot', icon: Bot, badge: 'AI' },
  { href: '/agents', label: 'Agent Activity Hub', icon: Cpu, badge: '6 Agents' },
  { href: '/guardrails', label: 'Merchant Guardrails', icon: ShieldCheck },
  { href: '/intelligence', label: 'Strategy Intelligence', icon: TrendingUp, badge: 'Learning' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { metrics, cases } = useRecovery();

  const pendingApprovalCount = cases.filter(c => c.status === 'APPROVAL_REQUIRED').length;

  return (
    <aside className="w-64 bg-[#09111e] border-r border-slate-800/80 flex flex-col justify-between h-screen sticky top-0 select-none z-30">
      {/* Brand Header */}
      <div>
        <div className="p-5 border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-razorpay-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Zap className="w-5 h-5 text-white fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base tracking-tight text-white">Razorpay</span>
                <span className="text-xs px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-semibold border border-blue-500/30">BRAIN</span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">Revenue Recovery AI</p>
            </div>
          </Link>
        </div>

        {/* Live Status Pill */}
        <div className="px-4 py-3 mx-3 mt-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-semibold text-emerald-300">Autonomous Mode</span>
          </div>
          <span className="text-[10px] text-emerald-400/80 font-mono">6/6 ONLINE</span>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1 mt-2">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all group ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badgeCount && pendingApprovalCount > 0 ? (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                    {pendingApprovalCount} Review
                  </span>
                ) : item.badge ? (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded font-semibold ${
                      item.badge === 'Live'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : item.badge === 'AI'
                        ? 'bg-purple-500/20 text-purple-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer System Stats */}
      <div className="p-4 border-t border-slate-800/80 bg-[#060c16]">
        <div className="rounded-xl p-3 bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Recovered Live</span>
            <span className="font-semibold text-emerald-400 font-mono">
              ₹{(metrics.recoveredRevenue / 100000).toFixed(2)}L
            </span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${metrics.recoveryRate}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
            <span>Recovery Rate: <strong className="text-white">{metrics.recoveryRate}%</strong></span>
            <span className="text-emerald-400 font-medium">+{metrics.aiImpactRate}% vs Standard</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>Razorpay Track 3</span>
          <span className="text-slate-400 font-mono">v2.4 Autonomous</span>
        </div>
      </div>
    </aside>
  );
}
