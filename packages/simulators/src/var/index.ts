/**
 * VaR / Expected Shortfall Simulator
 * Professional-grade market risk calculation library
 *
 * @module @simulators/var
 */

// Types
export * from './types';

// Statistical utilities
export * from './utils/statistics';
export * from './utils/correlation';

// Data generation
export * from './data-generator';

// VaR calculation methods
export { calculateHistoricalVaR, type HistoricalVaRParams } from './historical';
export { calculateVarianceCovarianceVaR, type VarCovParams } from './variance-covariance';
export { calculateMonteCarloVaR, calculateRollingVaR, type MonteCarloParams } from './monte-carlo';

// Re-export commonly used types for convenience
export type {
  Position,
  Portfolio,
  VaRResult,
  VaRMethod,
  VaRParameters,
  ConfidenceLevel,
  TimeHorizon,
  HistoricalPeriod,
  AssetClass,
  AssetReturns,
  ComponentVaR,
  MarginalVaR,
  IncrementalVaR,
  DistributionData,
  CorrelationMatrix,
  StressScenario,
  StressTestResult,
  PortfolioTemplate,
  SimulatedAssetData,
} from './types';

import type {
  Position,
  VaRResult,
  VaRMethod,
  ConfidenceLevel,
  TimeHorizon,
  HistoricalPeriod,
  AssetReturns,
  StressScenario,
} from './types';

import { calculateHistoricalVaR } from './historical';
import { calculateVarianceCovarianceVaR } from './variance-covariance';
import { calculateMonteCarloVaR } from './monte-carlo';
import { generateHistoricalPrices, calculateReturnsFromPrices, ASSET_UNIVERSE, STRESS_SCENARIOS } from './data-generator';

/**
 * Main VaR Calculator class
 * Provides a unified interface for all VaR calculation methods
 */
export class VaRCalculator {
  private positions: Position[];
  private assetReturns: AssetReturns[];
  private priceHistory: Map<string, number[]>;

  constructor(positions: Position[] = []) {
    this.positions = positions;
    this.priceHistory = new Map();
    this.assetReturns = [];
  }

  /**
   * Set portfolio positions
   */
  setPositions(positions: Position[]): void {
    this.positions = positions;
  }

  /**
   * Add a position to the portfolio
   */
  addPosition(position: Position): void {
    this.positions.push(position);
  }

  /**
   * Remove a position from the portfolio
   */
  removePosition(positionId: string): void {
    this.positions = this.positions.filter(p => p.id !== positionId);
  }

  /**
   * Get current positions
   */
  getPositions(): Position[] {
    return this.positions;
  }

  /**
   * Generate simulated historical data for the portfolio
   */
  generateHistoricalData(historicalPeriod: HistoricalPeriod): void {
    const numDays = historicalPeriod * 252; // Trading days per year

    // Get asset data from universe
    const assetsData = this.positions.map(p =>
      ASSET_UNIVERSE.find(a => a.ticker === p.ticker)
    ).filter(Boolean) as typeof ASSET_UNIVERSE;

    // Generate price history
    this.priceHistory = generateHistoricalPrices(assetsData, numDays);

    // Calculate returns
    this.assetReturns = calculateReturnsFromPrices(this.positions, this.priceHistory);
  }

  /**
   * Set custom historical returns (for real data)
   */
  setAssetReturns(returns: AssetReturns[]): void {
    this.assetReturns = returns;
  }

  /**
   * Calculate VaR using the specified method
   */
  calculateVaR(
    method: VaRMethod,
    confidenceLevel: ConfidenceLevel,
    timeHorizon: TimeHorizon,
    options: {
      numSimulations?: number;
      stressScenarios?: StressScenario[];
    } = {}
  ): VaRResult {
    const {
      numSimulations = 10000,
      stressScenarios = STRESS_SCENARIOS,
    } = options;

    // Ensure we have historical data
    if (this.assetReturns.length === 0) {
      this.generateHistoricalData(1); // Default to 1 year
    }

    switch (method) {
      case 'historical':
        return calculateHistoricalVaR({
          positions: this.positions,
          assetReturns: this.assetReturns,
          confidenceLevel,
          timeHorizon,
          stressScenarios,
        });

      case 'variance-covariance':
        return calculateVarianceCovarianceVaR({
          positions: this.positions,
          assetReturns: this.assetReturns,
          confidenceLevel,
          timeHorizon,
          stressScenarios,
        });

      case 'monte-carlo':
        return calculateMonteCarloVaR({
          positions: this.positions,
          assetReturns: this.assetReturns,
          confidenceLevel,
          timeHorizon,
          numSimulations,
          stressScenarios,
        });

      default:
        throw new Error(`Unknown VaR method: ${method}`);
    }
  }

  /**
   * Calculate VaR using all three methods for comparison
   */
  calculateAllMethods(
    confidenceLevel: ConfidenceLevel,
    timeHorizon: TimeHorizon,
    numSimulations: number = 10000
  ): { historical: VaRResult; varianceCovariance: VaRResult; monteCarlo: VaRResult } {
    // Ensure we have historical data
    if (this.assetReturns.length === 0) {
      this.generateHistoricalData(1);
    }

    return {
      historical: this.calculateVaR('historical', confidenceLevel, timeHorizon),
      varianceCovariance: this.calculateVaR('variance-covariance', confidenceLevel, timeHorizon),
      monteCarlo: this.calculateVaR('monte-carlo', confidenceLevel, timeHorizon, { numSimulations }),
    };
  }

  /**
   * Get portfolio summary statistics
   */
  getPortfolioSummary(): {
    totalValue: number;
    numPositions: number;
    assetClassBreakdown: Record<string, { value: number; percent: number }>;
    topPositions: { ticker: string; name: string; value: number; percent: number }[];
  } {
    const totalValue = this.positions.reduce((sum, p) => sum + p.quantity * p.currentPrice, 0);
    const numPositions = this.positions.length;

    // Asset class breakdown
    const assetClassBreakdown: Record<string, { value: number; percent: number }> = {};
    this.positions.forEach(p => {
      const value = p.quantity * p.currentPrice;
      if (!assetClassBreakdown[p.assetClass]) {
        assetClassBreakdown[p.assetClass] = { value: 0, percent: 0 };
      }
      assetClassBreakdown[p.assetClass].value += value;
    });
    Object.keys(assetClassBreakdown).forEach(key => {
      assetClassBreakdown[key].percent = assetClassBreakdown[key].value / totalValue;
    });

    // Top positions
    const topPositions = this.positions
      .map(p => ({
        ticker: p.ticker,
        name: p.name,
        value: p.quantity * p.currentPrice,
        percent: (p.quantity * p.currentPrice) / totalValue,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return {
      totalValue,
      numPositions,
      assetClassBreakdown,
      topPositions,
    };
  }
}

/**
 * Utility function to format currency
 */
export function formatCurrency(value: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Utility function to format percentage
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Utility function to format large numbers
 */
export function formatNumber(value: number): string {
  if (Math.abs(value) >= 1e9) {
    return `${(value / 1e9).toFixed(2)}B`;
  }
  if (Math.abs(value) >= 1e6) {
    return `${(value / 1e6).toFixed(2)}M`;
  }
  if (Math.abs(value) >= 1e3) {
    return `${(value / 1e3).toFixed(2)}K`;
  }
  return value.toFixed(2);
}

/**
 * Get risk level based on VaR percentage
 */
export function getRiskLevel(varPercent: number): 'low' | 'medium' | 'high' | 'critical' {
  if (varPercent < 0.02) return 'low';
  if (varPercent < 0.05) return 'medium';
  if (varPercent < 0.10) return 'high';
  return 'critical';
}

/**
 * Get confidence level display name
 */
export function getConfidenceLevelName(level: ConfidenceLevel): string {
  const names: Record<ConfidenceLevel, string> = {
    0.90: '90%',
    0.95: '95%',
    0.99: '99%',
    0.995: '99.5%',
  };
  return names[level];
}

/**
 * Get time horizon display name
 */
export function getTimeHorizonName(horizon: TimeHorizon): string {
  const names: Record<TimeHorizon, string> = {
    1: '1 Day',
    10: '10 Days (Basel III)',
    21: '1 Month',
    252: '1 Year',
  };
  return names[horizon];
}

/**
 * Get VaR method display name
 */
export function getMethodName(method: VaRMethod): string {
  const names: Record<VaRMethod, string> = {
    'historical': 'Historical Simulation',
    'variance-covariance': 'Variance-Covariance',
    'monte-carlo': 'Monte Carlo',
  };
  return names[method];
}
