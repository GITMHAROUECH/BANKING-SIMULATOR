'use client';

import React from 'react';
import { Settings, Info, Shield, Clock, Calendar, Cpu } from 'lucide-react';
import type { ConfidenceLevel, TimeHorizon, HistoricalPeriod } from '@simulators/var/types';
import type { VaRParameters } from '../hooks/useVaRCalculation';
import { cn } from '@/lib/utils';

interface ParametersPanelProps {
  parameters: VaRParameters;
  onParametersChange: (params: Partial<VaRParameters>) => void;
}

const CONFIDENCE_LEVELS: { value: ConfidenceLevel; label: string; description: string }[] = [
  { value: 0.90, label: '90%', description: 'Lower confidence, smaller VaR' },
  { value: 0.95, label: '95%', description: 'Standard confidence level' },
  { value: 0.99, label: '99%', description: 'High confidence (regulatory)' },
  { value: 0.995, label: '99.5%', description: 'Very high confidence' },
];

const TIME_HORIZONS: { value: TimeHorizon; label: string; description: string }[] = [
  { value: 1, label: '1 Day', description: 'Daily risk measure' },
  { value: 10, label: '10 Days', description: 'Basel III standard' },
  { value: 21, label: '1 Month', description: 'Monthly horizon (~21 trading days)' },
  { value: 252, label: '1 Year', description: 'Annual risk measure' },
];

const HISTORICAL_PERIODS: { value: HistoricalPeriod; label: string; description: string }[] = [
  { value: 1, label: '1 Year', description: '252 trading days' },
  { value: 2, label: '2 Years', description: '504 trading days' },
  { value: 5, label: '5 Years', description: '1,260 trading days' },
];

const SIMULATION_COUNTS = [10000, 50000, 100000, 500000, 1000000];

export function ParametersPanel({
  parameters,
  onParametersChange,
}: ParametersPanelProps) {
  const [showTooltip, setShowTooltip] = React.useState<string | null>(null);

  return (
    <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-terminal-border flex items-center gap-2">
        <Settings className="w-5 h-5 text-risk-green" />
        <h2 className="font-semibold text-text-primary">Risk Parameters</h2>
      </div>

      <div className="p-4 space-y-6">
        {/* Confidence Level */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-text-muted" />
              <span className="text-sm font-medium text-text-primary">Confidence Level</span>
              <button
                onMouseEnter={() => setShowTooltip('confidence')}
                onMouseLeave={() => setShowTooltip(null)}
                className="relative"
              >
                <Info className="w-3.5 h-3.5 text-text-muted hover:text-text-secondary" />
                {showTooltip === 'confidence' && (
                  <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-terminal-surface border border-terminal-border rounded-lg shadow-terminal z-10 text-xs text-text-secondary">
                    The probability that actual losses will not exceed the VaR estimate. Higher confidence means larger VaR values.
                  </div>
                )}
              </button>
            </div>
            <span className="font-mono text-risk-green text-lg">
              {(parameters.confidenceLevel * 100).toFixed(1)}%
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {CONFIDENCE_LEVELS.map(level => (
              <button
                key={level.value}
                onClick={() => onParametersChange({ confidenceLevel: level.value })}
                className={cn(
                  "py-2 px-3 rounded-lg text-sm font-medium transition-all",
                  parameters.confidenceLevel === level.value
                    ? "bg-risk-green/20 text-risk-green border border-risk-green"
                    : "bg-terminal-surface text-text-secondary border border-terminal-border hover:border-terminal-hover"
                )}
              >
                {level.label}
              </button>
            ))}
          </div>

          {/* Slider */}
          <input
            type="range"
            min="0.9"
            max="0.995"
            step="0.005"
            value={parameters.confidenceLevel}
            onChange={(e) => onParametersChange({
              confidenceLevel: parseFloat(e.target.value) as ConfidenceLevel
            })}
            className="w-full"
          />
        </div>

        {/* Time Horizon */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-text-muted" />
              <span className="text-sm font-medium text-text-primary">Time Horizon</span>
              <button
                onMouseEnter={() => setShowTooltip('horizon')}
                onMouseLeave={() => setShowTooltip(null)}
                className="relative"
              >
                <Info className="w-3.5 h-3.5 text-text-muted hover:text-text-secondary" />
                {showTooltip === 'horizon' && (
                  <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-terminal-surface border border-terminal-border rounded-lg shadow-terminal z-10 text-xs text-text-secondary">
                    The period over which risk is measured. Basel III requires 10-day VaR for market risk capital. VaR scales with √T (square root of time).
                  </div>
                )}
              </button>
            </div>
            <span className="text-sm text-text-secondary">
              {TIME_HORIZONS.find(h => h.value === parameters.timeHorizon)?.label}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {TIME_HORIZONS.map(horizon => (
              <button
                key={horizon.value}
                onClick={() => onParametersChange({ timeHorizon: horizon.value })}
                className={cn(
                  "py-2 px-3 rounded-lg text-sm transition-all",
                  parameters.timeHorizon === horizon.value
                    ? "bg-risk-blue/20 text-risk-blue border border-risk-blue"
                    : "bg-terminal-surface text-text-secondary border border-terminal-border hover:border-terminal-hover",
                  horizon.value === 10 && parameters.timeHorizon !== 10 && "ring-1 ring-risk-yellow/30"
                )}
              >
                <div className="font-medium">{horizon.label}</div>
                {horizon.value === 10 && (
                  <div className="text-xs text-risk-yellow mt-0.5">Basel III</div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Historical Period */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-text-muted" />
              <span className="text-sm font-medium text-text-primary">Historical Period</span>
              <button
                onMouseEnter={() => setShowTooltip('period')}
                onMouseLeave={() => setShowTooltip(null)}
                className="relative"
              >
                <Info className="w-3.5 h-3.5 text-text-muted hover:text-text-secondary" />
                {showTooltip === 'period' && (
                  <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-terminal-surface border border-terminal-border rounded-lg shadow-terminal z-10 text-xs text-text-secondary">
                    The length of historical data used for calculations. Longer periods capture more market regimes but may include outdated patterns.
                  </div>
                )}
              </button>
            </div>
            <span className="text-sm text-text-secondary">
              {HISTORICAL_PERIODS.find(p => p.value === parameters.historicalPeriod)?.description}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {HISTORICAL_PERIODS.map(period => (
              <button
                key={period.value}
                onClick={() => onParametersChange({ historicalPeriod: period.value })}
                className={cn(
                  "py-2 px-3 rounded-lg text-sm transition-all",
                  parameters.historicalPeriod === period.value
                    ? "bg-risk-yellow/20 text-risk-yellow border border-risk-yellow"
                    : "bg-terminal-surface text-text-secondary border border-terminal-border hover:border-terminal-hover"
                )}
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>

        {/* Monte Carlo Simulations (only shown for Monte Carlo method) */}
        {parameters.method === 'monte-carlo' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-text-muted" />
                <span className="text-sm font-medium text-text-primary">Simulations</span>
                <button
                  onMouseEnter={() => setShowTooltip('simulations')}
                  onMouseLeave={() => setShowTooltip(null)}
                  className="relative"
                >
                  <Info className="w-3.5 h-3.5 text-text-muted hover:text-text-secondary" />
                  {showTooltip === 'simulations' && (
                    <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-terminal-surface border border-terminal-border rounded-lg shadow-terminal z-10 text-xs text-text-secondary">
                      Number of Monte Carlo paths to simulate. More simulations increase accuracy but take longer to compute.
                    </div>
                  )}
                </button>
              </div>
              <span className="font-mono text-sm text-text-secondary">
                {parameters.numSimulations.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {SIMULATION_COUNTS.map(count => (
                <button
                  key={count}
                  onClick={() => onParametersChange({ numSimulations: count })}
                  className={cn(
                    "py-2 px-2 rounded-lg text-xs transition-all",
                    parameters.numSimulations === count
                      ? "bg-purple-500/20 text-purple-400 border border-purple-500"
                      : "bg-terminal-surface text-text-secondary border border-terminal-border hover:border-terminal-hover"
                  )}
                >
                  {count >= 1000000 ? '1M' : count >= 1000 ? `${count / 1000}K` : count}
                </button>
              ))}
            </div>

            <div className="text-xs text-text-muted flex items-center gap-2">
              <div className="flex-1 h-1 bg-terminal-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-risk-green via-risk-yellow to-risk-red transition-all"
                  style={{
                    width: `${Math.min(100, (parameters.numSimulations / 1000000) * 100)}%`
                  }}
                />
              </div>
              <span>
                {parameters.numSimulations < 50000 ? 'Fast' :
                 parameters.numSimulations < 200000 ? 'Balanced' :
                 parameters.numSimulations < 500000 ? 'Accurate' : 'High Precision'}
              </span>
            </div>
          </div>
        )}

        {/* Quick Info Summary */}
        <div className="p-3 bg-terminal-surface rounded-lg border border-terminal-border">
          <div className="text-xs text-text-muted space-y-1">
            <div className="flex justify-between">
              <span>VaR Interpretation:</span>
              <span className="text-text-secondary">
                {((1 - parameters.confidenceLevel) * 100).toFixed(1)}% chance of exceeding
              </span>
            </div>
            <div className="flex justify-between">
              <span>Expected Breaches/Year:</span>
              <span className="text-text-secondary">
                {Math.round((1 - parameters.confidenceLevel) * 252)} days
              </span>
            </div>
            <div className="flex justify-between">
              <span>Scaling Factor:</span>
              <span className="font-mono text-text-secondary">
                √{parameters.timeHorizon} = {Math.sqrt(parameters.timeHorizon).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
