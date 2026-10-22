'use client';

import React from 'react';
import {
  X,
  Shield,
  Clock,
  CheckCircle2,
  Database,
  FileText,
  User,
  Cpu,
  Globe,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';

export function AuditLogModal() {
  const { isAuditModalOpen, closeAuditModal, auditLogs, environment } = useRecovery();

  if (!isAuditModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#09111e] border-2 border-slate-700/80 rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between max-h-[90vh] animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  AUDIT LOGS & EVENT TRACEABILITY
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                  {environment} MODE ({auditLogs.length} LOGS)
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Immutable chronological log of all webhook ingestions, AI decisions, and human approvals
              </p>
            </div>
          </div>

          <button
            onClick={closeAuditModal}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Logs List */}
        <div className="my-4 overflow-y-auto flex-1 space-y-2.5 pr-1 max-h-[480px]">
          {auditLogs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
              No audit logs recorded yet in {environment} Mode.
            </div>
          ) : (
            auditLogs.map((log) => {
              let icon = <Cpu className="w-3.5 h-3.5 text-blue-400" />;
              if (log.actorType === 'MERCHANT_USER') icon = <User className="w-3.5 h-3.5 text-amber-400" />;
              if (log.actorType === 'WEBHOOK') icon = <Globe className="w-3.5 h-3.5 text-emerald-400" />;

              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {icon}
                      <span className="font-bold text-white font-mono text-[11px]">{log.action}</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
                        {log.resourceType}: {log.resourceId}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 pl-5 leading-relaxed">
                    {log.details}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={closeAuditModal}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Close Audit Logs
          </button>
        </div>
      </div>
    </div>
  );
}
