'use client';

import React from 'react';
import { MetricCards } from '@/components/dashboard/MetricCards';
import { RevenueLeakBanner } from '@/components/dashboard/RevenueLeakBanner';
import { RecoveryFunnel } from '@/components/dashboard/RecoveryFunnel';
import { RecoveryCharts } from '@/components/dashboard/RecoveryCharts';
import { AgentLiveFeed } from '@/components/dashboard/AgentLiveFeed';
import { ActionTriageQueue } from '@/components/dashboard/ActionTriageQueue';

export default function WarRoomPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              RECOVERY WAR ROOM
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-razorpay-500/20 text-razorpay-300 font-mono text-xs font-bold border border-razorpay-500/30">
              AUTONOMOUS V2.4
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Autonomous multi-agent intelligence detecting, diagnosing, and recovering lost payment revenue
          </p>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <MetricCards />

      {/* Revenue Leak Detection Alert with 4-Step Incident Wizard */}
      <RevenueLeakBanner />

      {/* Operational Work Triage Queue (Ready / Urgent / Diagnostics) */}
      <ActionTriageQueue />

      {/* 5-Stage Multi-Agent Recovery Funnel */}
      <RecoveryFunnel />

      {/* Real-Time Analytics & Charts */}
      <RecoveryCharts />

      {/* Active Agent Telemetry Live Feed */}
      <div>
        <AgentLiveFeed />
      </div>
    </div>
  );
}
