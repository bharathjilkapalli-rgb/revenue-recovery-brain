'use client';

import React from 'react';
import { StrategyPerformance } from '@/components/intelligence/StrategyPerformance';

export default function IntelligencePage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">
          STRATEGY INTELLIGENCE & CLOSED LEARNING LOOP
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Dynamic reinforcement analytics tracking recovery conversions, average resolution times, and historical outcome feedback
        </p>
      </div>

      <StrategyPerformance />
    </div>
  );
}
