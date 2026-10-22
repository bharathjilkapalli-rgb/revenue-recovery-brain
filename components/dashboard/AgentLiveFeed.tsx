'use client';

import React from 'react';
import { Cpu, Clock, Zap, CheckCircle2, AlertTriangle, ShieldCheck, FileText } from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function AgentLiveFeed() {
  const { auditLogs, openAuditModal, environment } = useRecovery();

  const displayLogs = auditLogs.slice(0, 6);

  return (
    <div className="fintech-card rounded-2xl p-5 shadow-lg border border-slate-800/80 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            MULTI-AGENT EVENT AUDIT LOG
          </h3>
          <p className="text-xs text-slate-400">
            Real-time audit stream of agent decisions and webhook processing in {environment} Mode
          </p>
        </div>

        <button
          onClick={openAuditModal}
          className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition-colors"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>View All Logs ({auditLogs.length})</span>
        </button>
      </div>

      {displayLogs.length === 0 ? (
        <div className="p-8 rounded-xl bg-slate-900/40 border border-slate-800/60 text-center text-xs text-slate-500 font-mono">
          No audit telemetry recorded yet. Ingest a webhook or emit a test event.
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayLogs.map((log) => {
            let badgeStyle = 'bg-blue-500/10 text-blue-400 border-blue-500/30';
            if (log.action.includes('SETTLED') || log.action.includes('RECOVERED')) {
              badgeStyle = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
            } else if (log.action.includes('APPROVED')) {
              badgeStyle = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
            } else if (log.action.includes('BLOCKED')) {
              badgeStyle = 'bg-rose-500/10 text-rose-300 border-rose-500/30';
            }

            return (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors flex items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white font-mono text-[11px] truncate">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {log.resourceType}: {log.resourceId}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate max-w-lg">
                    {log.details}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${badgeStyle}`}>
                    {log.actorType}
                  </span>
                  <div className="text-[9px] text-slate-500 font-mono mt-1">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
