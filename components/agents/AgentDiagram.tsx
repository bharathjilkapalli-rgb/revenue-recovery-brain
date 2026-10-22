'use client';

import React, { useState } from 'react';
import {
  Cpu,
  Search,
  Sparkles,
  UserCheck,
  TrendingUp,
  ShieldCheck,
  Zap,
  RotateCcw,
  ArrowDown,
  CheckCircle2,
  Clock,
  Code2,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

const AGENT_NODES = [
  {
    id: 'diagnosis',
    name: 'Diagnosis Agent',
    role: 'Root Cause & Telemetry Analysis',
    status: 'ACTIVE',
    icon: Search,
    color: 'from-blue-500/20 to-blue-900/10 border-blue-500/40 text-blue-400',
    latency: '120ms',
    accuracy: '94%',
    description: 'Diagnoses failure reasons (liquidity mismatch, card expiry, bank switch downtime) beyond generic error codes.',
    sampleInput: {
      payment_id: 'pay_9823',
      amount: 4999,
      status: 'failed',
      failure_reason: 'Insufficient Funds',
      history_success_rate: 0.94,
    },
    sampleOutput: {
      root_cause: 'Temporary liquidity & salary cycle mismatch',
      classification: 'RECOVERABLE',
      confidence: 0.94,
      severity: 'LOW',
    },
  },
  {
    id: 'prediction',
    name: 'Prediction Agent',
    role: 'Dynamic Probability & Yield Scoring',
    status: 'ACTIVE',
    icon: Sparkles,
    color: 'from-cyan-500/20 to-cyan-900/10 border-cyan-500/40 text-cyan-400',
    latency: '145ms',
    accuracy: '89%',
    description: 'Calculates dynamic recovery probability, expected monetary recovery yield, and customer churn risk.',
    sampleInput: {
      customer_ltv: 89900,
      subscription_tenure_months: 18,
      churn_score: 0.12,
      base_recoverability: 0.85,
    },
    sampleOutput: {
      recovery_probability: 0.89,
      expected_recovery_value: 4449,
      customer_value: 'HIGH',
      churn_risk: 'LOW',
      priority: 'HIGH',
    },
  },
  {
    id: 'customer',
    name: 'Customer Context Agent',
    role: 'Behavioral & Liquidity Window Profiler',
    status: 'ACTIVE',
    icon: UserCheck,
    color: 'from-purple-500/20 to-purple-900/10 border-purple-500/40 text-purple-400',
    latency: '95ms',
    accuracy: '96%',
    description: 'Identifies customer preferred payment rail (UPI/Card), optimal engagement hours, and channel responsiveness.',
    sampleInput: {
      customer_id: 'cust_sig_1',
      preferred_method: 'UPI',
      prior_payment_hours: [19, 20, 21],
    },
    sampleOutput: {
      preferred_payment_method: 'UPI',
      optimal_payment_window: '19:00-22:00',
      previous_successful_recovery: 'UPI_PAYMENT_LINK',
      customer_loyalty: 'HIGH',
    },
  },
  {
    id: 'strategy',
    name: 'Strategy Agent',
    role: 'Multi-Rail Recovery Decision Engine',
    status: 'ACTIVE',
    icon: TrendingUp,
    color: 'from-emerald-500/20 to-emerald-900/10 border-emerald-500/40 text-emerald-400',
    latency: '210ms',
    accuracy: '91%',
    description: 'Simulates and compares recovery options (Payment link, Salary window retry, AutoPay switch) and selects the Next Best Action.',
    sampleInput: {
      diagnosis_classification: 'RECOVERABLE',
      prediction_prob: 0.89,
      preferred_channel: 'UPI',
    },
    sampleOutput: {
      recommended_action: 'SEND_PAYMENT_LINK',
      scheduled_time: '20:15',
      recovery_probability: 0.89,
      expected_recovery_value: 4449,
      confidence: 0.89,
    },
  },
  {
    id: 'guardrail',
    name: 'Guardrail Agent',
    role: 'Merchant Policy & Safety Enforcement',
    status: 'ACTIVE',
    icon: ShieldCheck,
    color: 'from-amber-500/20 to-amber-900/10 border-amber-500/40 text-amber-400',
    latency: '60ms',
    accuracy: '99.9%',
    description: 'Enforces maximum retries, contact frequencies, autonomous spend limits, and high-value manager sign-off thresholds.',
    sampleInput: {
      proposed_strategy: 'SEND_PAYMENT_LINK',
      amount: 4999,
      max_retries_allowed: 3,
      high_value_ceiling: 45000,
    },
    sampleOutput: {
      status: 'APPROVED',
      violations: [],
      requires_human_approval: false,
      reason: 'Action complies with all merchant safety limits.',
    },
  },
  {
    id: 'execution',
    name: 'Execution Agent',
    role: 'Autonomous Razorpay Workflow Dispatcher',
    status: 'ACTIVE',
    icon: Zap,
    color: 'from-teal-500/20 to-teal-900/10 border-teal-500/40 text-teal-400',
    latency: '340ms',
    accuracy: '98%',
    description: 'Generates secure Razorpay payment shortlinks, crafts personalized WhatsApp/SMS copy, and handles settlement telemetry.',
    sampleInput: {
      action: 'SEND_PAYMENT_LINK',
      phone: '+91 9899128392',
      amount: 4999,
    },
    sampleOutput: {
      status: 'SUCCESS',
      recovery_channel: 'UPI_LINK',
      payment_link_url: 'https://rzp.io/i/rec_9823_1048',
      time_elapsed_seconds: 2.14,
    },
  },
  {
    id: 'learning',
    name: 'Learning Loop Engine',
    role: 'Closed-Loop Strategy Optimization',
    status: 'ACTIVE',
    icon: RotateCcw,
    color: 'from-rose-500/20 to-rose-900/10 border-rose-500/40 text-rose-400',
    latency: '80ms',
    accuracy: '95%',
    description: 'Tracks recovery outcomes and dynamically updates future strategy weights for similar failure profiles.',
    sampleInput: {
      strategy_used: 'SEND_PAYMENT_LINK',
      customer_segment: 'Loyal Customer',
      result: 'SUCCESS',
    },
    sampleOutput: {
      success_rate_updated: '84%',
      confidence_boost: '+0.5%',
      reinforced_window: '19:00-22:00',
    },
  },
];

export function AgentDiagram() {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('strategy');
  const selectedAgent = AGENT_NODES.find((a) => a.id === selectedAgentId) || AGENT_NODES[0];

  return (
    <div className="space-y-6">
      {/* Top Architecture Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {AGENT_NODES.slice(0, 4).map((agent) => {
          const Icon = agent.icon;
          const isSelected = selectedAgentId === agent.id;

          return (
            <div
              key={agent.id}
              onClick={() => setSelectedAgentId(agent.id)}
              className={`fintech-card rounded-2xl p-4 cursor-pointer transition-all border ${
                isSelected
                  ? 'border-blue-500 ring-2 ring-blue-500/30 bg-slate-900'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2 rounded-xl border ${agent.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {agent.status}
                </span>
              </div>

              <h4 className="text-sm font-bold text-white">{agent.name}</h4>
              <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{agent.description}</p>

              <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>Latency: {agent.latency}</span>
                <span className="text-blue-400">Accuracy: {agent.accuracy}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Downstream Execution Flow Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {AGENT_NODES.slice(4).map((agent) => {
          const Icon = agent.icon;
          const isSelected = selectedAgentId === agent.id;

          return (
            <div
              key={agent.id}
              onClick={() => setSelectedAgentId(agent.id)}
              className={`fintech-card rounded-2xl p-4 cursor-pointer transition-all border ${
                isSelected
                  ? 'border-blue-500 ring-2 ring-blue-500/30 bg-slate-900'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2 rounded-xl border ${agent.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {agent.status}
                </span>
              </div>

              <h4 className="text-sm font-bold text-white">{agent.name}</h4>
              <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{agent.description}</p>

              <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>Latency: {agent.latency}</span>
                <span className="text-blue-400">Accuracy: {agent.accuracy}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Deep-Dive Agent Inspector */}
      <div className="fintech-card rounded-2xl p-6 border border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl border ${selectedAgent.color}`}>
              {React.createElement(selectedAgent.icon, { className: 'w-6 h-6' })}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">{selectedAgent.name}</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono">
                  {selectedAgent.role}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{selectedAgent.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">THROUGHPUT</span>
              <span className="text-white font-bold">500 req/min</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">AVG LATENCY</span>
              <span className="text-emerald-400 font-bold">{selectedAgent.latency}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sample Input Payload */}
          <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-blue-400" />
                Input Telemetry Payload (JSON)
              </span>
              <span className="text-[10px] font-mono text-slate-500">Structured Stream</span>
            </div>
            <pre className="text-xs font-mono text-blue-300 overflow-x-auto p-3 bg-slate-900/60 rounded-lg border border-slate-800">
              {JSON.stringify(selectedAgent.sampleInput, null, 2)}
            </pre>
          </div>

          {/* Sample Output Decision */}
          <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                Agent Output Decision (JSON)
              </span>
              <span className="text-[10px] font-mono text-emerald-400">Validated</span>
            </div>
            <pre className="text-xs font-mono text-emerald-300 overflow-x-auto p-3 bg-slate-900/60 rounded-lg border border-slate-800">
              {JSON.stringify(selectedAgent.sampleOutput, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
