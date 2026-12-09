'use client';

import React, { useSyncExternalStore } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';

const HOURLY_DATA = [
  { time: '00:00', aiRecovered: 14000, standardRecovered: 8000 },
  { time: '04:00', aiRecovered: 8000, standardRecovered: 4000 },
  { time: '08:00', aiRecovered: 45000, standardRecovered: 24000 },
  { time: '11:00', aiRecovered: 95000, standardRecovered: 52000 },
  { time: '14:00', aiRecovered: 160000, standardRecovered: 90000 },
  { time: '17:00', aiRecovered: 240000, standardRecovered: 135000 },
  { time: '20:00', aiRecovered: 285000, standardRecovered: 160000 },
  { time: '23:00', aiRecovered: 875000, standardRecovered: 510000 },
];

const FAILURE_DATA = [
  { name: 'Insufficient Funds', count: 185, recoverable: 160, color: '#0c8ce9' },
  { name: 'Card Expired', count: 94, recoverable: 90, color: '#3b82f6' },
  { name: 'Bank Failure', count: 72, recoverable: 65, color: '#06b6d4' },
  { name: 'Network Timeout', count: 54, recoverable: 52, color: '#10b981' },
  { name: 'Auth Drop-off', count: 48, recoverable: 40, color: '#8b5cf6' },
  { name: 'Multi-Retry Block', count: 47, recoverable: 18, color: '#f43f5e' },
];

// SSR-safe hydration flip: false on the server and during hydration, true
// immediately after — no effect, no setState, no cascade render.
const subscribeOnMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

export function RecoveryCharts() {
  const mounted = useSyncExternalStore(
    subscribeOnMount,
    getMountedSnapshot,
    getServerMountedSnapshot
  );

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80 lg:col-span-2 h-72 flex items-center justify-center text-slate-500 text-xs font-mono">
          Loading Live Recovery Velocity...
        </div>
        <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80 h-72 flex items-center justify-center text-slate-500 text-xs font-mono">
          Loading Failure Cause Telemetry...
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 24-Hour Recovery Curve */}
      <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80 lg:col-span-2 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              HOURLY RECOVERY VELOCITY
            </h3>
            <p className="text-xs text-slate-400">
              Autonomous AI multi-agent recovery vs Traditional generic retry baseline
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="text-slate-300 font-medium">AI Recovery Brain</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
              <span className="text-slate-500">Standard Generic Retry</span>
            </div>
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={HOURLY_DATA} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAi" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorStandard" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#64748b" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#64748b" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickFormatter={(val) => `₹${val / 1000}k`}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
              />
              <Area
                type="monotone"
                dataKey="aiRecovered"
                name="AI Brain Recovered"
                stroke="#10b981"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorAi)"
              />
              <Area
                type="monotone"
                dataKey="standardRecovered"
                name="Standard Rule Retry"
                stroke="#64748b"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fillOpacity={1}
                fill="url(#colorStandard)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Failure Reason Breakdown Bar Chart */}
      <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              FAILURE CAUSE AUDIT
            </h3>
            <p className="text-xs text-slate-400">Total vs Recoverable by cause</p>
          </div>
          <span className="text-[11px] font-mono text-blue-400 font-bold">500 EVENTS</span>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={FAILURE_DATA}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#94a3b8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={85}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '10px',
                  fontSize: '11px',
                }}
              />
              <Bar dataKey="count" name="Total Failures" fill="#1e293b" radius={[0, 4, 4, 0]} />
              <Bar dataKey="recoverable" name="Recoverable" fill="#0c8ce9" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
