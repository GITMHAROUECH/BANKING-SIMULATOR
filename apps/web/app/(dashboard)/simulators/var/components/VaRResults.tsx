'use client';

import React from 'react';
import {
  AlertTriangle,
  TrendingDown,
  Layers,
  ArrowDownRight,
  Plus,
  Shield,
  Clock,
  Zap,
  Info,
} from 'lucide-react';
import type { VaRResult, VaRMethod } from '@simulators/var/types';
import { cn } from '@/lib/utils';
import { formatCurrency, formatPercent, formatCompact } from '@/lib/utils';

interface VaRResultsProps {
  result: VaRResult | null;
  comparisonResults?: {
    historical: VaRResult | null;
    varianceCovariance: VaRResult | null;
    monteCarlo: VaRResult | null;
  } | null;
  isCalculating: boolean;
  calculationProgress: number;
  error: string | null;
}

const METHOD_LABELS: Record<VaRMethod, string> = {
  'historical': 'Historical',
  'variance-covariance': 'Var-Cov',
  'monte-carlo': 'Monte Carlo',
};

const METHOD_COLORS: Record<VaRMethod, string> = {
  'historical': 'text-risk-blue',
  'variance-covariance': 'text-risk-green',
  'monte-carlo': 'text-purple-400',
};

function getRiskLevel(varPercent: number): { level: string; color: string; bgColor: string } {
  if (varPercent < 0.02) return { level: 'Low', color: 'text-risk-green', bgColor: 'bg-risk-green/10' };
  if (varPercent < 0.05) return { level: 'Moderate', color: 'text-risk-yellow', bgColor: 'bg-risk-yellow/10' };
  if (varPercent < 0.10) return { level: 'High', color: 'text-orange-400', bgColor: 'bg-orange-400/10' };
  return { level: 'Critical', color: 'text-risk-red', bgColor: 'bg-risk-red/10' };
}

export function VaRResults({
  result,
  comparisonResults,
  isCalculating,
  calculationProgress,
  error,
}: VaRResultsProps) {
  // Loading state
  if (isCalculating) {
    return (
      <div className="bg-terminal-card border border-terminal-border rounded-lg p-8">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-terminal-border" />
            <div
              className="absolute inset-0 rounded-full border-4 border-risk-green border-t-transparent animate-spin"
              style={{
                clipPath: `polygon(0 0, 100% 0, 100% ${calculationProgress}%, 0 ${calculationProgress}%)`
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-lg text-risk-green">{calculationProgress}%</span>
            </div>
          </div>
          <p className="text-text-secondary">Calculating VaR...</p>
          <p className="text-xs text-text-muted mt-1">
            {calculationProgress < 30 ? 'Generating historical data...' :
             calculationProgress < 60 ? 'Running simulations...' :
             calculationProgress < 90 ? 'Analyzing results...' : 'Finalizing...'}
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-terminal-card border border-risk-red/30 rounded-lg p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-risk-red flex-shrink-0" />
          <div>
            <h3 className="font-medium text-risk-red">Calculation Error</h3>
            <p className="text-sm text-text-secondary mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (!result) {
    return (
      <div className="bg-terminal-card border border-terminal-border rounded-lg p-8">
        <div className="text-center text-text-muted">
          <TrendingDown className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No results yet</p>
          <p className="text-xs mt-1">Add positions and click Calculate</p>
        </div>
      </div>
    );
  }

  const riskLevel = getRiskLevel(result.varPercent);

  return (
    <div className="space-y-4">
      {/* Main VaR Display */}
      <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-terminal-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-risk-green" />
            <h2 className="font-semibold text-text-primary">Risk Metrics</h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-muted">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {result.calculationTime.toFixed(0)}ms
            </span>
            <span className={METHOD_COLORS[result.method]}>
              {METHOD_LABELS[result.method]}
            </span>
          </div>
        </div>

        <div className="p-4">
          {/* Primary Metrics */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            {/* VaR */}
            <div className="p-4 bg-terminal-surface rounded-lg border border-terminal-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-muted">Value at Risk</span>
                <span className={cn("text-xs px-2 py-0.5 rounded", riskLevel.bgColor, riskLevel.color)}>
                  {riskLevel.level} Risk
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-risk-red">
                  {formatCurrency(result.var)}
                </span>
                <span className="font-mono text-lg text-text-muted">
                  ({formatPercent(result.varPercent)})
                </span>
              </div>
              <div className="mt-2 text-xs text-text-muted flex items-center gap-1">
                <Info className="w-3 h-3" />
                <span>
                  {((1 - result.confidenceLevel) * 100).toFixed(1)}% chance of losing more than this
                </span>
              </div>
            </div>

            {/* Expected Shortfall */}
            <div className="p-4 bg-terminal-surface rounded-lg border border-terminal-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-muted">Expected Shortfall (CVaR)</span>
                <span className="text-xs text-text-muted">Tail Risk</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-risk-red">
                  {formatCurrency(result.expectedShortfall)}
                </span>
                <span className="font-mono text-lg text-text-muted">
                  ({formatPercent(result.expectedShortfallPercent)})
                </span>
              </div>
              <div className="mt-2 text-xs text-text-muted flex items-center gap-1">
                <Info className="w-3 h-3" />
                <span>Average loss when VaR is breached</span>
              </div>
            </div>
          </div>

          {/* Secondary Metrics */}
          <div className="grid grid-cols-3 gap-3">
            {/* Portfolio Value */}
            <div className="p-3 bg-terminal-surface rounded-lg border border-terminal-border">
              <div className="text-xs text-text-muted mb-1">Portfolio Value</div>
              <div className="font-mono text-lg text-risk-green">
                {formatCurrency(result.portfolioValue)}
              </div>
            </div>

            {/* Undiversified VaR */}
            <div className="p-3 bg-terminal-surface rounded-lg border border-terminal-border">
              <div className="text-xs text-text-muted mb-1">Undiversified VaR</div>
              <div className="font-mono text-lg text-text-secondary">
                {formatCurrency(result.undiversifiedVaR)}
              </div>
            </div>

            {/* Diversification Benefit */}
            <div className="p-3 bg-terminal-surface rounded-lg border border-risk-green/30">
              <div className="text-xs text-text-muted mb-1">Diversification Benefit</div>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-lg text-risk-green">
                  {formatCurrency(result.diversificationBenefit)}
                </span>
                <span className="text-xs text-risk-green">
                  ({formatPercent(result.diversificationBenefitPercent)})
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Results */}
      {comparisonResults && (
        <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-terminal-border">
            <h3 className="font-semibold text-text-primary">Method Comparison</h3>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-3 gap-4">
              {(['historical', 'varianceCovariance', 'monteCarlo'] as const).map(method => {
                const methodResult = comparisonResults[method];
                if (!methodResult) return null;

                const methodKey = method === 'varianceCovariance' ? 'variance-covariance' : method === 'monteCarlo' ? 'monte-carlo' : method;

                return (
                  <div
                    key={method}
                    className={cn(
                      "p-4 rounded-lg border",
                      methodResult === result
                        ? "border-risk-green bg-risk-green/5"
                        : "border-terminal-border bg-terminal-surface"
                    )}
                  >
                    <div className={cn("text-sm font-medium mb-3", METHOD_COLORS[methodKey as VaRMethod])}>
                      {METHOD_LABELS[methodKey as VaRMethod]}
                    </div>
                    <div className="space-y-2">
                      <div>
                        <div className="text-xs text-text-muted">VaR</div>
                        <div className="font-mono text-lg text-text-primary">
                          {formatCurrency(methodResult.var)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-text-muted">ES</div>
                        <div className="font-mono text-sm text-text-secondary">
                          {formatCurrency(methodResult.expectedShortfall)}
                        </div>
                      </div>
                      <div className="text-xs text-text-muted">
                        {methodResult.calculationTime.toFixed(0)}ms
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Component VaR */}
      <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-terminal-border flex items-center gap-2">
          <Layers className="w-5 h-5 text-risk-blue" />
          <h3 className="font-semibold text-text-primary">Component VaR</h3>
          <span className="text-xs text-text-muted ml-auto">
            Contribution to Total Risk
          </span>
        </div>
        <div className="p-4">
          <div className="space-y-3">
            {result.componentVaR
              .sort((a, b) => b.percentContribution - a.percentContribution)
              .map(component => (
                <div key={component.assetId} className="flex items-center gap-3">
                  <div className="w-24 flex-shrink-0">
                    <div className="font-mono text-sm text-text-primary">{component.ticker}</div>
                    <div className="text-xs text-text-muted truncate">{component.name}</div>
                  </div>
                  <div className="flex-1">
                    <div className="h-2 bg-terminal-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-risk-blue to-risk-green rounded-full transition-all"
                        style={{ width: `${component.percentContribution * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="w-20 text-right">
                    <div className="font-mono text-sm text-text-primary">
                      {formatPercent(component.percentContribution)}
                    </div>
                    <div className="text-xs text-text-muted">
                      {formatCompact(component.componentVaR)}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Marginal & Incremental VaR */}
      <div className="grid grid-cols-2 gap-4">
        {/* Marginal VaR */}
        <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-terminal-border flex items-center gap-2">
            <ArrowDownRight className="w-5 h-5 text-risk-yellow" />
            <h3 className="font-semibold text-text-primary">Marginal VaR</h3>
          </div>
          <div className="p-4">
            <div className="text-xs text-text-muted mb-3">
              Sensitivity of VaR to small position changes
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {result.marginalVaR.map(mv => (
                <div key={mv.assetId} className="flex items-center justify-between py-1 border-b border-terminal-border/50 last:border-0">
                  <span className="font-mono text-sm text-text-secondary">{mv.ticker}</span>
                  <span className={cn(
                    "font-mono text-sm",
                    mv.marginalVaR > 0 ? "text-risk-red" : "text-risk-green"
                  )}>
                    {formatPercent(mv.marginalVaRPercent)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Incremental VaR */}
        <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-terminal-border flex items-center gap-2">
            <Plus className="w-5 h-5 text-purple-400" />
            <h3 className="font-semibold text-text-primary">Incremental VaR</h3>
          </div>
          <div className="p-4">
            <div className="text-xs text-text-muted mb-3">
              Impact of adding/removing entire position
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {result.incrementalVaR
                .sort((a, b) => Math.abs(b.incrementalVaR) - Math.abs(a.incrementalVaR))
                .map(iv => (
                  <div key={iv.assetId} className="flex items-center justify-between py-1 border-b border-terminal-border/50 last:border-0">
                    <span className="font-mono text-sm text-text-secondary">{iv.ticker}</span>
                    <div className="text-right">
                      <span className={cn(
                        "font-mono text-sm",
                        iv.incrementalVaR > 0 ? "text-risk-red" : "text-risk-green"
                      )}>
                        {iv.incrementalVaR > 0 ? '+' : ''}{formatCompact(iv.incrementalVaR)}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stress Test Results */}
      {result.stressTestResults && result.stressTestResults.length > 0 && (
        <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-terminal-border flex items-center gap-2">
            <Zap className="w-5 h-5 text-risk-red" />
            <h3 className="font-semibold text-text-primary">Stress Test Scenarios</h3>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {result.stressTestResults
                .sort((a, b) => b.portfolioLossPercent - a.portfolioLossPercent)
                .slice(0, 8)
                .map(stress => (
                  <div
                    key={stress.scenarioId}
                    className="p-3 bg-terminal-surface rounded-lg border border-terminal-border"
                  >
                    <div className="text-xs text-text-muted mb-1 truncate" title={stress.scenarioName}>
                      {stress.scenarioName}
                    </div>
                    <div className="font-mono text-lg text-risk-red">
                      -{formatPercent(stress.portfolioLossPercent)}
                    </div>
                    <div className="text-xs text-text-muted">
                      {formatCurrency(stress.portfolioLoss)}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
