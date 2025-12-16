'use client';

import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { BarChart3, Grid3X3, PieChartIcon, AlertTriangle, TrendingUp } from 'lucide-react';
import type { VaRResult } from '@simulators/var/types';
import { cn } from '@/lib/utils';
import { formatCurrency, formatPercent, formatCompact } from '@/lib/utils';

interface VaRChartsProps {
  result: VaRResult | null;
}

type ChartTab = 'distribution' | 'correlation' | 'contribution' | 'stress';

const CHART_TABS: { id: ChartTab; label: string; icon: React.ReactNode }[] = [
  { id: 'distribution', label: 'P&L Distribution', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'correlation', label: 'Correlations', icon: <Grid3X3 className="w-4 h-4" /> },
  { id: 'contribution', label: 'Risk Contribution', icon: <PieChartIcon className="w-4 h-4" /> },
  { id: 'stress', label: 'Stress Tests', icon: <AlertTriangle className="w-4 h-4" /> },
];

const COLORS = [
  '#00ff88', '#4488ff', '#ffcc00', '#ff4444', '#aa44ff',
  '#00ccff', '#ff8844', '#44ff44', '#ff44aa', '#8844ff',
];

export function VaRCharts({ result }: VaRChartsProps) {
  const [activeTab, setActiveTab] = useState<ChartTab>('distribution');

  if (!result) {
    return (
      <div className="bg-terminal-card border border-terminal-border rounded-lg p-8">
        <div className="text-center text-text-muted">
          <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Charts will appear after calculation</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
      {/* Tab Navigation */}
      <div className="flex border-b border-terminal-border overflow-x-auto">
        {CHART_TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap",
              activeTab === tab.id
                ? "text-risk-green border-b-2 border-risk-green bg-risk-green/5"
                : "text-text-secondary hover:text-text-primary hover:bg-terminal-hover"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Chart Content */}
      <div className="p-4">
        {activeTab === 'distribution' && <DistributionChart result={result} />}
        {activeTab === 'correlation' && <CorrelationHeatmap result={result} />}
        {activeTab === 'contribution' && <ContributionChart result={result} />}
        {activeTab === 'stress' && <StressChart result={result} />}
      </div>
    </div>
  );
}

// Distribution Chart
function DistributionChart({ result }: { result: VaRResult }) {
  const data = result.distribution.bins.map((bin, index) => ({
    range: bin.start,
    count: bin.count,
    frequency: bin.frequency,
    isBeyondVaR: bin.isBeyondVaR,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;

    return (
      <div className="bg-terminal-card border border-terminal-border rounded-lg p-3 shadow-terminal">
        <div className="text-xs text-text-muted">P&L Range</div>
        <div className="font-mono text-sm text-text-primary">
          {formatCurrency(payload[0].payload.range)}
        </div>
        <div className="text-xs text-text-muted mt-2">Frequency</div>
        <div className="font-mono text-sm text-text-primary">
          {formatPercent(payload[0].payload.frequency)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-text-primary">P&L Distribution</h3>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-risk-red" />
            <span className="text-text-muted">VaR: {formatCurrency(result.var)}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-orange-500" />
            <span className="text-text-muted">ES: {formatCurrency(result.expectedShortfall)}</span>
          </div>
        </div>
      </div>

      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
            <XAxis
              dataKey="range"
              tickFormatter={(v) => formatCompact(v)}
              tick={{ fill: '#606070', fontSize: 10 }}
              stroke="#2a2a3e"
            />
            <YAxis
              tickFormatter={(v) => formatPercent(v, 1)}
              tick={{ fill: '#606070', fontSize: 10 }}
              stroke="#2a2a3e"
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              x={result.distribution.varCutoff}
              stroke="#ff4444"
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ value: 'VaR', fill: '#ff4444', fontSize: 10, position: 'top' }}
            />
            <ReferenceLine
              x={result.distribution.esCutoff}
              stroke="#ff8844"
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ value: 'ES', fill: '#ff8844', fontSize: 10, position: 'top' }}
            />
            <Bar dataKey="frequency" radius={[2, 2, 0, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isBeyondVaR ? '#ff4444' : '#00ff88'}
                  fillOpacity={entry.isBeyondVaR ? 0.8 : 0.6}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-4 gap-3">
        <div className="p-2 bg-terminal-surface rounded-lg">
          <div className="text-xs text-text-muted">Mean</div>
          <div className="font-mono text-sm text-text-primary">
            {formatCurrency(result.distribution.mean)}
          </div>
        </div>
        <div className="p-2 bg-terminal-surface rounded-lg">
          <div className="text-xs text-text-muted">Std Dev</div>
          <div className="font-mono text-sm text-text-primary">
            {formatCurrency(result.distribution.stdDev)}
          </div>
        </div>
        <div className="p-2 bg-terminal-surface rounded-lg">
          <div className="text-xs text-text-muted">Skewness</div>
          <div className="font-mono text-sm text-text-primary">
            {result.distribution.skewness.toFixed(3)}
          </div>
        </div>
        <div className="p-2 bg-terminal-surface rounded-lg">
          <div className="text-xs text-text-muted">Kurtosis</div>
          <div className="font-mono text-sm text-text-primary">
            {result.distribution.kurtosis.toFixed(3)}
          </div>
        </div>
      </div>
    </div>
  );
}

// Correlation Heatmap
function CorrelationHeatmap({ result }: { result: VaRResult }) {
  const { tickers, matrix } = result.correlationMatrix;

  const getColor = (value: number): string => {
    if (value >= 0.7) return '#00ff88';
    if (value >= 0.4) return '#4488ff';
    if (value >= 0.1) return '#2a2a3e';
    if (value >= -0.1) return '#1a1a2e';
    if (value >= -0.4) return '#ffcc00';
    return '#ff4444';
  };

  const getTextColor = (value: number): string => {
    if (Math.abs(value) > 0.5) return '#ffffff';
    return '#a0a0b0';
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-text-primary">Correlation Matrix</h3>

      <div className="overflow-x-auto">
        <div className="min-w-max">
          {/* Header Row */}
          <div className="flex">
            <div className="w-20 h-10" />
            {tickers.map(ticker => (
              <div
                key={ticker}
                className="w-16 h-10 flex items-center justify-center text-xs font-mono text-text-secondary"
                style={{ transform: 'rotate(-45deg)' }}
              >
                {ticker}
              </div>
            ))}
          </div>

          {/* Matrix Rows */}
          {matrix.map((row, i) => (
            <div key={tickers[i]} className="flex">
              <div className="w-20 h-12 flex items-center justify-end pr-2 text-xs font-mono text-text-secondary">
                {tickers[i]}
              </div>
              {row.map((value, j) => (
                <div
                  key={`${i}-${j}`}
                  className="w-16 h-12 flex items-center justify-center text-xs font-mono transition-all hover:scale-110 rounded"
                  style={{
                    backgroundColor: getColor(value),
                    color: getTextColor(value),
                  }}
                  title={`${tickers[i]} ↔ ${tickers[j]}: ${value.toFixed(2)}`}
                >
                  {value.toFixed(2)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 text-xs text-text-muted">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#ff4444' }} />
          <span>Strong Negative</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#1a1a2e' }} />
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#00ff88' }} />
          <span>Strong Positive</span>
        </div>
      </div>
    </div>
  );
}

// Contribution Chart (Pie + Bar)
function ContributionChart({ result }: { result: VaRResult }) {
  const pieData = result.componentVaR
    .sort((a, b) => b.percentContribution - a.percentContribution)
    .map((component, index) => ({
      name: component.ticker,
      value: component.percentContribution * 100,
      componentVaR: component.componentVaR,
      color: COLORS[index % COLORS.length],
    }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;

    return (
      <div className="bg-terminal-card border border-terminal-border rounded-lg p-3 shadow-terminal">
        <div className="font-mono text-sm text-text-primary">{payload[0].name}</div>
        <div className="text-xs text-text-muted mt-1">
          Contribution: {payload[0].value.toFixed(1)}%
        </div>
        <div className="text-xs text-text-muted">
          Component VaR: {formatCurrency(payload[0].payload.componentVaR)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-text-primary">Risk Contribution by Asset</h3>

      <div className="grid grid-cols-2 gap-4">
        {/* Pie Chart */}
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend / Bar List */}
        <div className="space-y-2 overflow-y-auto max-h-[300px]">
          {pieData.map((item, index) => (
            <div key={item.name} className="flex items-center gap-3">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-text-primary">{item.name}</span>
                  <span className="font-mono text-sm text-text-secondary">
                    {item.value.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 bg-terminal-border rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${item.value}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Portfolio Weights vs Risk Contribution */}
      <div className="p-3 bg-terminal-surface rounded-lg">
        <div className="text-xs text-text-muted mb-2">
          Weight vs Risk Contribution Analysis
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          {result.componentVaR
            .map(c => {
              const riskRatio = c.percentContribution / c.weight;
              return { ...c, riskRatio };
            })
            .sort((a, b) => b.riskRatio - a.riskRatio)
            .slice(0, 3)
            .map(c => (
              <div key={c.assetId} className="p-2 bg-terminal-card rounded">
                <div className="font-mono text-text-primary">{c.ticker}</div>
                <div className="text-text-muted">
                  Weight: {formatPercent(c.weight)}
                </div>
                <div className={cn(
                  c.riskRatio > 1.2 ? 'text-risk-red' : c.riskRatio < 0.8 ? 'text-risk-green' : 'text-text-secondary'
                )}>
                  Risk Ratio: {c.riskRatio.toFixed(2)}x
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

// Stress Test Chart
function StressChart({ result }: { result: VaRResult }) {
  if (!result.stressTestResults || result.stressTestResults.length === 0) {
    return (
      <div className="text-center py-8 text-text-muted">
        No stress test results available
      </div>
    );
  }

  const data = result.stressTestResults
    .sort((a, b) => b.portfolioLossPercent - a.portfolioLossPercent)
    .map(stress => ({
      name: stress.scenarioName.split(' ')[0], // Short name
      fullName: stress.scenarioName,
      loss: -stress.portfolioLossPercent * 100, // Negative for visual
      lossAmount: stress.portfolioLoss,
    }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.[0]) return null;

    return (
      <div className="bg-terminal-card border border-terminal-border rounded-lg p-3 shadow-terminal">
        <div className="text-sm text-text-primary mb-1">{payload[0].payload.fullName}</div>
        <div className="text-xs text-risk-red">
          Loss: {formatPercent(-payload[0].value / 100)}
        </div>
        <div className="text-xs text-text-muted">
          {formatCurrency(payload[0].payload.lossAmount)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-text-primary">Stress Test Scenarios</h3>

      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 10, right: 30, left: 80, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
            <XAxis
              type="number"
              tickFormatter={(v) => `${Math.abs(v).toFixed(0)}%`}
              tick={{ fill: '#606070', fontSize: 10 }}
              stroke="#2a2a3e"
              domain={['dataMin', 0]}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: '#a0a0b0', fontSize: 11 }}
              stroke="#2a2a3e"
              width={70}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="loss" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    Math.abs(entry.loss) > 30 ? '#ff4444' :
                    Math.abs(entry.loss) > 20 ? '#ff8844' :
                    Math.abs(entry.loss) > 10 ? '#ffcc00' :
                    '#00ff88'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Worst Case Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-risk-red/10 border border-risk-red/30 rounded-lg">
          <div className="text-xs text-text-muted mb-1">Worst Case Scenario</div>
          <div className="font-medium text-text-primary">{data[0]?.fullName}</div>
          <div className="font-mono text-lg text-risk-red">
            -{formatPercent(-data[0]?.loss / 100)}
          </div>
        </div>
        <div className="p-3 bg-terminal-surface rounded-lg">
          <div className="text-xs text-text-muted mb-1">Average Stress Loss</div>
          <div className="font-mono text-lg text-text-primary">
            -{formatPercent(data.reduce((sum, d) => sum + Math.abs(d.loss), 0) / data.length / 100)}
          </div>
          <div className="text-xs text-text-muted mt-1">
            Across {data.length} scenarios
          </div>
        </div>
      </div>
    </div>
  );
}
