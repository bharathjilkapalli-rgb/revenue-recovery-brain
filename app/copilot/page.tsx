'use client';

import React from 'react';
import { CopilotChat } from '@/components/copilot/CopilotChat';

export default function CopilotPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">
          MERCHANT AI COPILOT
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Conversational executive AI for diagnosing revenue leaks, evaluating customer risks, and executing batch recoveries
        </p>
      </div>

      <CopilotChat />
    </div>
  );
}
