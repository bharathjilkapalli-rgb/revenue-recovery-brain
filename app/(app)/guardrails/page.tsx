'use client';

import React from 'react';
import { PolicyEditor } from '@/components/guardrails/PolicyEditor';

export default function GuardrailsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">
          MERCHANT GUARDRAILS & POLICIES
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Define safety boundaries, retry limits, customer communication caps, and human authorization thresholds
        </p>
      </div>

      <PolicyEditor />
    </div>
  );
}
