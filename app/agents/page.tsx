'use client';

import React from 'react';
import { AgentDiagram } from '@/components/agents/AgentDiagram';

export default function AgentsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              MULTI-AGENT ACTIVITY HUB
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold border border-emerald-500/30">
              6 SPECIALIZED AGENTS ACTIVE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time topology, latency telemetry, and structured decision logs for the autonomous recovery pipeline
          </p>
        </div>
      </div>

      <AgentDiagram />
    </div>
  );
}
