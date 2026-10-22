'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Zap,
  TrendingDown,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { useRecovery } from '@/lib/store/recoveryContext';
import { CopilotMessage } from '@/types';

export function CopilotChat() {
  const { copilotMessages, addCopilotMessage, bulkExecuteHighProbability, metrics, environment } = useRecovery();
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [copilotMessages, isTyping]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    // Add user message
    addCopilotMessage({
      sender: 'merchant',
      text: text,
    });

    setInputValue('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, environment }),
      });

      if (res.ok) {
        const data = await res.json();
        if (text.toLowerCase().includes('execute')) {
          bulkExecuteHighProbability();
        }

        addCopilotMessage({
          sender: 'ai',
          text: data.answer,
          structuredData: data.structuredData,
          quickActions: data.quickActions,
        });
      } else {
        throw new Error('Copilot response error');
      }
    } catch (err) {
      addCopilotMessage({
        sender: 'ai',
        text: `Based on the database records in ${environment} Mode, we currently track **₹${metrics.revenueAtRisk.toLocaleString('en-IN')} in revenue at risk** with **₹${metrics.predictedRecoverable.toLocaleString('en-IN')} recoverable**.`,
      });
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fintech-card rounded-2xl border border-slate-800 shadow-xl flex flex-col h-[calc(100vh-140px)] overflow-hidden">
      {/* Copilot Header */}
      <div className="p-4 border-b border-slate-800 bg-[#070d18] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/20">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Merchant AI Copilot</h3>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono text-[10px] border border-purple-500/30">
                {environment} DATABASE ENGINE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Autonomous financial analysis and recovery strategy execution
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Connected to Event Stream</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4">
        {copilotMessages.map((msg) => {
          const isAi = msg.sender === 'ai';

          return (
            <div
              key={msg.id}
              className={`flex gap-3.5 ${isAi ? 'justify-start' : 'justify-end'}`}
            >
              {isAi && (
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0 mt-1">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed ${
                  isAi
                    ? 'bg-slate-900/90 border border-slate-800 text-slate-200'
                    : 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>

                {/* Structured Data Attachment */}
                {msg.structuredData && (
                  <div className="mt-3 p-3 rounded-xl bg-black/40 border border-slate-800 space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {msg.structuredData.title}
                    </div>
                    <div className="space-y-1.5">
                      {msg.structuredData.items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0">
                          <span className="text-slate-300">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">{item.value}</span>
                            {item.badge && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] bg-blue-500/20 text-blue-300 font-medium">
                                {item.badge}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Action Suggestion Chips */}
                {msg.quickActions && msg.quickActions.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex flex-wrap gap-2">
                    {msg.quickActions.map((qa, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(qa.label)}
                        className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-medium transition-colors flex items-center gap-1.5"
                      >
                        <Zap className="w-3 h-3 text-blue-400" />
                        <span>{qa.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="text-[10px] text-slate-400 mt-2 text-right">
                  {msg.timestamp}
                </div>
              </div>

              {!isAi && (
                <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {isTyping && (
          <div className="flex gap-3.5 items-center">
            <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span>Querying database telemetry & ranking recovery options...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Prompt Box */}
      <div className="p-4 border-t border-slate-800 bg-[#070d18]">
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Ask AI Copilot (e.g. 'Why did revenue drop today?', 'How much can we recover?', 'Execute plan')..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend(inputValue)}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <button
            onClick={() => handleSend(inputValue)}
            disabled={!inputValue.trim()}
            className="p-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold transition-all shadow-md shadow-blue-600/20"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
