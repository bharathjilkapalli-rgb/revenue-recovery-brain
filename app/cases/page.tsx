'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  Zap,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';
import { CaseStatus, RecoveryCase } from '@/types';

export default function CasesPage() {
  const { cases, openInvestigation, bulkExecuteHighProbability, environment } = useRecovery();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterReason, setFilterReason] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      // Search
      const matchSearch =
        search === '' ||
        c.customer.name.toLowerCase().includes(search.toLowerCase()) ||
        c.paymentId.toLowerCase().includes(search.toLowerCase()) ||
        c.payment.failureReason.toLowerCase().includes(search.toLowerCase());

      // Status filter
      let matchStatus = true;
      if (filterStatus === 'HIGH_PROBABILITY') {
        matchStatus = c.prediction.recoveryProbability >= 0.8;
      } else if (filterStatus === 'HIGH_VALUE') {
        matchStatus = c.payment.amount >= 20000;
      } else if (filterStatus === 'APPROVAL_REQUIRED') {
        matchStatus = c.status === 'APPROVAL_REQUIRED';
      } else if (filterStatus === 'RECOVERED') {
        matchStatus = c.status === 'RECOVERED';
      } else if (filterStatus === 'READY') {
        matchStatus = c.status === 'RECOVERY_READY';
      }

      // Reason filter
      let matchReason = true;
      if (filterReason !== 'ALL') {
        matchReason = c.payment.failureReason === filterReason;
      }

      return matchSearch && matchStatus && matchReason;
    });
  }, [cases, search, filterStatus, filterReason]);

  const totalPages = Math.ceil(filteredCases.length / pageSize) || 1;
  const paginatedCases = filteredCases.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              RECOVERY CASES DIRECTORY
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono text-xs font-bold border border-blue-500/30">
              {cases.length} TOTAL RECORDS ({environment} MODE)
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Searchable multi-agent telemetry directory of all lost, at-risk, and recovered payments
          </p>
        </div>

        {cases.length > 0 && (
          <button
            onClick={bulkExecuteHighProbability}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-razorpay-500 to-blue-600 hover:from-razorpay-600 hover:to-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-500/20 transition-all self-start sm:self-auto"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>Auto-Recover Ready Cases ({cases.filter(c => c.status === 'RECOVERY_READY' && c.prediction.recoveryProbability >= 0.75).length})</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="fintech-card rounded-2xl p-4 border border-slate-800 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search customer, ID, failure code..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Case Statuses ({cases.length})</option>
            <option value="HIGH_PROBABILITY">High Probability (&gt;80%)</option>
            <option value="HIGH_VALUE">High Value (&gt;₹20,000)</option>
            <option value="APPROVAL_REQUIRED">Requires Human Approval ({cases.filter(c => c.status === 'APPROVAL_REQUIRED').length})</option>
            <option value="READY">Recovery Ready</option>
            <option value="RECOVERED">Recovered Cases ({cases.filter(c => c.status === 'RECOVERED').length})</option>
          </select>

          {/* Reason Filter */}
          <select
            value={filterReason}
            onChange={(e) => {
              setFilterReason(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Failure Reasons</option>
            <option value="Insufficient Funds">Insufficient Funds</option>
            <option value="Card Expired">Card Expired</option>
            <option value="Temporary Bank Failure">Temporary Bank Failure</option>
            <option value="Network Timeout">Network Timeout</option>
            <option value="Authentication Failed">Authentication Failed</option>
            <option value="Recurring Payment Failed">Recurring Payment Failed</option>
            <option value="Multiple Retry Failure">Multiple Retry Failure</option>
            <option value="Payment Abandoned">Payment Abandoned</option>
          </select>
        </div>
      </div>

      {/* Cases Table or Clean Empty State */}
      {cases.length === 0 ? (
        <div className="fintech-card rounded-2xl p-12 border border-slate-800 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">No Recovery Records Found</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            In Live Mode, failed payment events will automatically create persistent recovery cases here upon webhook ingestion.
          </p>
        </div>
      ) : (
        <div className="fintech-card rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#070d18] text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 pl-4">Customer</th>
                  <th className="py-3.5">Amount</th>
                  <th className="py-3.5">Failure Reason</th>
                  <th className="py-3.5">Recovery Probability</th>
                  <th className="py-3.5">Recommended Strategy</th>
                  <th className="py-3.5">Guardrail</th>
                  <th className="py-3.5">Status</th>
                  <th className="py-3.5 text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedCases.map((c) => {
                  let statusBadge = (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Ready
                    </span>
                  );

                  if (c.status === 'APPROVAL_REQUIRED') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                        Approval Req.
                      </span>
                    );
                  } else if (c.status === 'RECOVERED') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 w-fit">
                        <CheckCircle2 className="w-3 h-3" /> Recovered
                      </span>
                    );
                  } else if (c.status === 'BLOCKED_BY_POLICY') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        Blocked
                      </span>
                    );
                  }

                  return (
                    <tr
                      key={c.id}
                      onClick={() => openInvestigation(c.id)}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors group"
                    >
                      <td className="py-3 pl-4">
                        <div className="font-bold text-white group-hover:text-blue-400 transition-colors">
                          {c.customer.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {c.customer.customerSegment} • LTV ₹{c.customer.lifetimeValue.toLocaleString('en-IN')}
                        </div>
                      </td>

                      <td className="py-3 font-bold font-mono text-white text-sm">
                        ₹{c.payment.amount.toLocaleString('en-IN')}
                      </td>

                      <td className="py-3">
                        <div className="text-slate-200 font-medium">{c.payment.failureReason}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{c.payment.method}</div>
                      </td>

                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-14 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                c.prediction.recoveryProbability >= 0.8
                                  ? 'bg-emerald-400'
                                  : c.prediction.recoveryProbability >= 0.6
                                  ? 'bg-blue-400'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${c.prediction.recoveryProbability * 100}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold text-white">
                            {(c.prediction.recoveryProbability * 100).toFixed(0)}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium text-[11px] border border-slate-700/70">
                          {c.strategy.recommendedAction.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="py-3">
                        <span className={`text-[10px] font-mono font-bold ${
                          c.guardrail.status === 'APPROVED'
                            ? 'text-emerald-400'
                            : c.guardrail.status === 'HUMAN_APPROVAL_REQUIRED'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}>
                          {c.guardrail.status}
                        </span>
                      </td>

                      <td className="py-3">{statusBadge}</td>

                      <td className="py-3 text-right pr-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openInvestigation(c.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/30 text-[11px] font-semibold transition-all group-hover:border-blue-500/60"
                        >
                          Inspect AI →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="p-4 border-t border-slate-800 bg-[#070d18] flex items-center justify-between text-xs text-slate-400">
            <div>
              Showing <strong className="text-white">{(currentPage - 1) * pageSize + 1}</strong> to{' '}
              <strong className="text-white">{Math.min(currentPage * pageSize, filteredCases.length)}</strong> of{' '}
              <strong className="text-white">{filteredCases.length}</strong> matching cases
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-white px-2">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
