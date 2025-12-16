'use client';

import React from 'react';
import {
  Activity,
  Calculator,
  BookOpen,
  HelpCircle,
  ExternalLink,
  Github,
} from 'lucide-react';
import { PortfolioBuilder } from './components/PortfolioBuilder';
import { MethodSelector } from './components/MethodSelector';
import { ParametersPanel } from './components/ParametersPanel';
import { VaRResults } from './components/VaRResults';
import { VaRCharts } from './components/VaRCharts';
import { useVaRCalculation } from './hooks/useVaRCalculation';
import { cn } from '@/lib/utils';

export default function VaRSimulatorPage() {
  const {
    positions,
    addPosition,
    removePosition,
    updatePosition,
    clearPositions,
    loadTemplate,
    parameters,
    setParameters,
    result,
    isCalculating,
    error,
    calculate,
    calculationProgress,
    comparisonResults,
    compareAllMethods,
    portfolioValue,
    availableAssets,
    templates,
  } = useVaRCalculation();

  const [showHelp, setShowHelp] = React.useState(false);

  return (
    <div className="min-h-screen bg-terminal-bg">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-terminal-surface/95 backdrop-blur border-b border-terminal-border">
        <div className="max-w-[1920px] mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-risk-green/10 rounded-lg">
                <Activity className="w-6 h-6 text-risk-green" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-text-primary">
                  VaR / Expected Shortfall Simulator
                </h1>
                <p className="text-xs text-text-muted">
                  Professional Market Risk Analysis Tool
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowHelp(!showHelp)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm",
                  showHelp
                    ? "bg-risk-blue/20 text-risk-blue"
                    : "text-text-secondary hover:text-text-primary hover:bg-terminal-hover"
                )}
              >
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Help</span>
              </button>

              <button
                onClick={calculate}
                disabled={positions.length === 0 || isCalculating}
                className={cn(
                  "flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-all",
                  positions.length === 0 || isCalculating
                    ? "bg-terminal-border text-text-muted cursor-not-allowed"
                    : "bg-risk-green text-terminal-bg hover:bg-risk-green-dim hover:shadow-glow-green"
                )}
              >
                <Calculator className="w-4 h-4" />
                {isCalculating ? 'Calculating...' : 'Calculate VaR'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Help Panel */}
      {showHelp && (
        <div className="bg-terminal-card border-b border-terminal-border animate-slide-up">
          <div className="max-w-[1920px] mx-auto px-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-terminal-surface rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-risk-green" />
                  <h3 className="font-medium text-text-primary">What is VaR?</h3>
                </div>
                <p className="text-sm text-text-secondary">
                  Value at Risk (VaR) estimates the maximum potential loss of a portfolio
                  over a specified time period at a given confidence level.
                  For example, a 10-day 99% VaR of $1M means there's only a 1% chance
                  of losing more than $1M over 10 days.
                </p>
              </div>

              <div className="p-4 bg-terminal-surface rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-risk-blue" />
                  <h3 className="font-medium text-text-primary">Expected Shortfall</h3>
                </div>
                <p className="text-sm text-text-secondary">
                  Expected Shortfall (ES), also known as Conditional VaR (CVaR),
                  measures the average loss beyond the VaR threshold. It provides
                  a more complete picture of tail risk and is preferred by
                  regulators under Basel III.
                </p>
              </div>

              <div className="p-4 bg-terminal-surface rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Calculator className="w-4 h-4 text-risk-yellow" />
                  <h3 className="font-medium text-text-primary">How to Use</h3>
                </div>
                <ol className="text-sm text-text-secondary space-y-1">
                  <li>1. Build your portfolio using templates or add custom positions</li>
                  <li>2. Select a calculation method (Historical, Var-Cov, Monte Carlo)</li>
                  <li>3. Configure risk parameters (confidence, horizon)</li>
                  <li>4. Click "Calculate VaR" to run the analysis</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-[1920px] mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* Left Panel - Portfolio & Parameters */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            <PortfolioBuilder
              positions={positions}
              onAddPosition={addPosition}
              onRemovePosition={removePosition}
              onUpdatePosition={updatePosition}
              onClearPositions={clearPositions}
              onLoadTemplate={loadTemplate}
              availableAssets={availableAssets}
              templates={templates}
              portfolioValue={portfolioValue}
            />

            <MethodSelector
              selectedMethod={parameters.method}
              onMethodChange={(method) => setParameters({ method })}
              onCompareAll={compareAllMethods}
              isComparing={isCalculating}
            />

            <ParametersPanel
              parameters={parameters}
              onParametersChange={setParameters}
            />
          </div>

          {/* Right Panel - Results & Charts */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <VaRResults
              result={result}
              comparisonResults={comparisonResults}
              isCalculating={isCalculating}
              calculationProgress={calculationProgress}
              error={error}
            />

            <VaRCharts result={result} />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-terminal-border bg-terminal-surface mt-12">
        <div className="max-w-[1920px] mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <p className="text-sm text-text-secondary">
                VaR / Expected Shortfall Simulator
              </p>
              <p className="text-xs text-text-muted mt-1">
                Professional-grade market risk analysis. For educational purposes.
              </p>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-xs text-text-muted">
                <span className="font-medium text-text-secondary">Disclaimer:</span>{' '}
                This tool uses simulated data. Not for production use.
              </div>
            </div>
          </div>

          {/* Regulatory Info */}
          <div className="mt-6 pt-4 border-t border-terminal-border/50">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-text-muted">
              <div>
                <span className="text-text-secondary font-medium">Basel III</span>
                <p className="mt-1">10-day horizon, 99% confidence</p>
              </div>
              <div>
                <span className="text-text-secondary font-medium">Historical Method</span>
                <p className="mt-1">Non-parametric, actual returns</p>
              </div>
              <div>
                <span className="text-text-secondary font-medium">Var-Cov Method</span>
                <p className="mt-1">Parametric, assumes normality</p>
              </div>
              <div>
                <span className="text-text-secondary font-medium">Monte Carlo</span>
                <p className="mt-1">Simulation-based, flexible</p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
