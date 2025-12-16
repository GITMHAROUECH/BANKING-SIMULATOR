'use client';

import React from 'react';
import { BarChart3, TrendingUp, Dice6, Info } from 'lucide-react';
import type { VaRMethod } from '@simulators/var/types';
import { cn } from '@/lib/utils';

interface MethodSelectorProps {
  selectedMethod: VaRMethod;
  onMethodChange: (method: VaRMethod) => void;
  onCompareAll: () => void;
  isComparing?: boolean;
}

const METHODS: {
  id: VaRMethod;
  name: string;
  shortName: string;
  icon: React.ReactNode;
  description: string;
  pros: string[];
  cons: string[];
  bestFor: string;
}[] = [
  {
    id: 'historical',
    name: 'Historical Simulation',
    shortName: 'Historical',
    icon: <BarChart3 className="w-5 h-5" />,
    description: 'Uses actual historical returns without assumptions about distribution.',
    pros: [
      'No distribution assumptions',
      'Captures fat tails',
      'Simple to understand',
    ],
    cons: [
      'Requires sufficient data',
      'Past may not predict future',
      'Sensitive to sample period',
    ],
    bestFor: 'When you have abundant historical data and want to capture actual market behavior.',
  },
  {
    id: 'variance-covariance',
    name: 'Variance-Covariance',
    shortName: 'Var-Cov',
    icon: <TrendingUp className="w-5 h-5" />,
    description: 'Parametric approach assuming normally distributed returns.',
    pros: [
      'Fast computation',
      'Analytical formula',
      'Good for linear portfolios',
    ],
    cons: [
      'Assumes normality',
      'Underestimates tail risk',
      'Not for options',
    ],
    bestFor: 'Quick calculations on linear portfolios with normally distributed assets.',
  },
  {
    id: 'monte-carlo',
    name: 'Monte Carlo Simulation',
    shortName: 'Monte Carlo',
    icon: <Dice6 className="w-5 h-5" />,
    description: 'Simulates thousands of possible price paths using random sampling.',
    pros: [
      'Handles complex portfolios',
      'Flexible distributions',
      'Can model path dependency',
    ],
    cons: [
      'Computationally intensive',
      'Model risk',
      'Requires parameter estimation',
    ],
    bestFor: 'Complex portfolios with derivatives, non-linear instruments, or custom distributions.',
  },
];

export function MethodSelector({
  selectedMethod,
  onMethodChange,
  onCompareAll,
  isComparing = false,
}: MethodSelectorProps) {
  const [showTooltip, setShowTooltip] = React.useState<VaRMethod | null>(null);

  return (
    <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-terminal-border">
        <h2 className="font-semibold text-text-primary">Calculation Method</h2>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {METHODS.map(method => (
            <div key={method.id} className="relative">
              <button
                onClick={() => onMethodChange(method.id)}
                className={cn(
                  "w-full p-4 rounded-lg border-2 transition-all text-left group",
                  selectedMethod === method.id
                    ? "border-risk-green bg-risk-green/5"
                    : "border-terminal-border hover:border-terminal-hover bg-terminal-surface"
                )}
              >
                <div className="flex items-start justify-between">
                  <div className={cn(
                    "p-2 rounded-lg transition-colors",
                    selectedMethod === method.id
                      ? "bg-risk-green/20 text-risk-green"
                      : "bg-terminal-card text-text-secondary group-hover:text-text-primary"
                  )}>
                    {method.icon}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowTooltip(showTooltip === method.id ? null : method.id);
                    }}
                    className="p-1 text-text-muted hover:text-text-secondary"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>

                <h3 className={cn(
                  "mt-3 font-medium",
                  selectedMethod === method.id ? "text-risk-green" : "text-text-primary"
                )}>
                  {method.shortName}
                </h3>

                <p className="mt-1 text-xs text-text-muted line-clamp-2">
                  {method.description}
                </p>

                {selectedMethod === method.id && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-risk-green rounded-full animate-pulse" />
                )}
              </button>

              {/* Tooltip */}
              {showTooltip === method.id && (
                <div className="absolute top-full left-0 right-0 mt-2 p-4 bg-terminal-card border border-terminal-border rounded-lg shadow-terminal z-10 animate-fade-in">
                  <h4 className="font-medium text-text-primary mb-2">{method.name}</h4>

                  <div className="space-y-3">
                    <div>
                      <div className="text-xs text-risk-green font-medium mb-1">Advantages</div>
                      <ul className="text-xs text-text-secondary space-y-0.5">
                        {method.pros.map((pro, i) => (
                          <li key={i}>• {pro}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-xs text-risk-red font-medium mb-1">Limitations</div>
                      <ul className="text-xs text-text-secondary space-y-0.5">
                        {method.cons.map((con, i) => (
                          <li key={i}>• {con}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-xs text-risk-blue font-medium mb-1">Best For</div>
                      <p className="text-xs text-text-secondary">{method.bestFor}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowTooltip(null)}
                    className="mt-3 text-xs text-text-muted hover:text-text-primary"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Compare All Button */}
        <button
          onClick={onCompareAll}
          disabled={isComparing}
          className={cn(
            "mt-4 w-full py-2 rounded-lg border border-dashed transition-colors text-sm",
            isComparing
              ? "border-terminal-border text-text-muted cursor-not-allowed"
              : "border-risk-blue/50 text-risk-blue hover:border-risk-blue hover:bg-risk-blue/5"
          )}
        >
          {isComparing ? 'Comparing...' : 'Compare All Methods'}
        </button>
      </div>
    </div>
  );
}
