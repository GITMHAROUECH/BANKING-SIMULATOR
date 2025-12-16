'use client';

import { useState, useCallback, useMemo } from 'react';
import type {
  Position,
  VaRResult,
  VaRMethod,
  ConfidenceLevel,
  TimeHorizon,
  HistoricalPeriod,
  AssetReturns,
} from '@simulators/var/types';
import {
  VaRCalculator,
  ASSET_UNIVERSE,
  PORTFOLIO_TEMPLATES,
  STRESS_SCENARIOS,
  generateHistoricalPrices,
  calculateReturnsFromPrices,
} from '@simulators/var';

export interface VaRParameters {
  method: VaRMethod;
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  historicalPeriod: HistoricalPeriod;
  numSimulations: number;
}

export interface UseVaRCalculationReturn {
  // Portfolio management
  positions: Position[];
  addPosition: (position: Omit<Position, 'id'>) => void;
  removePosition: (id: string) => void;
  updatePosition: (id: string, updates: Partial<Position>) => void;
  clearPositions: () => void;
  loadTemplate: (templateId: string) => void;

  // Parameters
  parameters: VaRParameters;
  setParameters: (params: Partial<VaRParameters>) => void;

  // Calculation
  result: VaRResult | null;
  isCalculating: boolean;
  error: string | null;
  calculate: () => Promise<void>;
  calculationProgress: number;

  // Comparison mode
  comparisonResults: {
    historical: VaRResult | null;
    varianceCovariance: VaRResult | null;
    monteCarlo: VaRResult | null;
  } | null;
  compareAllMethods: () => Promise<void>;

  // Portfolio summary
  portfolioValue: number;
  portfolioSummary: {
    assetClassBreakdown: Record<string, { value: number; percent: number }>;
    topPositions: { ticker: string; name: string; value: number; percent: number }[];
  };

  // Available data
  availableAssets: typeof ASSET_UNIVERSE;
  templates: typeof PORTFOLIO_TEMPLATES;
  stressScenarios: typeof STRESS_SCENARIOS;
}

const DEFAULT_PARAMETERS: VaRParameters = {
  method: 'historical',
  confidenceLevel: 0.95,
  timeHorizon: 10, // Basel III standard
  historicalPeriod: 1,
  numSimulations: 10000,
};

export function useVaRCalculation(): UseVaRCalculationReturn {
  // State
  const [positions, setPositions] = useState<Position[]>([]);
  const [parameters, setParametersState] = useState<VaRParameters>(DEFAULT_PARAMETERS);
  const [result, setResult] = useState<VaRResult | null>(null);
  const [comparisonResults, setComparisonResults] = useState<{
    historical: VaRResult | null;
    varianceCovariance: VaRResult | null;
    monteCarlo: VaRResult | null;
  } | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calculationProgress, setCalculationProgress] = useState(0);
  const [assetReturns, setAssetReturns] = useState<AssetReturns[]>([]);

  // Memoized calculator
  const calculator = useMemo(() => new VaRCalculator(positions), [positions]);

  // Portfolio value calculation
  const portfolioValue = useMemo(() =>
    positions.reduce((sum, p) => sum + p.quantity * p.currentPrice, 0),
    [positions]
  );

  // Portfolio summary
  const portfolioSummary = useMemo(() => {
    const assetClassBreakdown: Record<string, { value: number; percent: number }> = {};

    positions.forEach(p => {
      const value = p.quantity * p.currentPrice;
      if (!assetClassBreakdown[p.assetClass]) {
        assetClassBreakdown[p.assetClass] = { value: 0, percent: 0 };
      }
      assetClassBreakdown[p.assetClass].value += value;
    });

    Object.keys(assetClassBreakdown).forEach(key => {
      assetClassBreakdown[key].percent = portfolioValue > 0
        ? assetClassBreakdown[key].value / portfolioValue
        : 0;
    });

    const topPositions = positions
      .map(p => ({
        ticker: p.ticker,
        name: p.name,
        value: p.quantity * p.currentPrice,
        percent: portfolioValue > 0 ? (p.quantity * p.currentPrice) / portfolioValue : 0,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return { assetClassBreakdown, topPositions };
  }, [positions, portfolioValue]);

  // Position management
  const addPosition = useCallback((position: Omit<Position, 'id'>) => {
    const newPosition: Position = {
      ...position,
      id: `${position.ticker}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
    setPositions(prev => [...prev, newPosition]);
    setResult(null);
    setComparisonResults(null);
  }, []);

  const removePosition = useCallback((id: string) => {
    setPositions(prev => prev.filter(p => p.id !== id));
    setResult(null);
    setComparisonResults(null);
  }, []);

  const updatePosition = useCallback((id: string, updates: Partial<Position>) => {
    setPositions(prev => prev.map(p =>
      p.id === id ? { ...p, ...updates } : p
    ));
    setResult(null);
    setComparisonResults(null);
  }, []);

  const clearPositions = useCallback(() => {
    setPositions([]);
    setResult(null);
    setComparisonResults(null);
    setAssetReturns([]);
  }, []);

  const loadTemplate = useCallback((templateId: string) => {
    const template = PORTFOLIO_TEMPLATES.find(t => t.id === templateId);
    if (!template) return;

    const newPositions: Position[] = template.positions.map(p => ({
      ...p,
      id: `${p.ticker}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }));

    setPositions(newPositions);
    setResult(null);
    setComparisonResults(null);
    setAssetReturns([]);
  }, []);

  // Parameters
  const setParameters = useCallback((params: Partial<VaRParameters>) => {
    setParametersState(prev => ({ ...prev, ...params }));
    setResult(null);
    setComparisonResults(null);
  }, []);

  // Generate historical data for positions
  const generateHistoricalData = useCallback(() => {
    if (positions.length === 0) return [];

    const numDays = parameters.historicalPeriod * 252;
    const assetsData = positions
      .map(p => ASSET_UNIVERSE.find(a => a.ticker === p.ticker))
      .filter(Boolean) as typeof ASSET_UNIVERSE;

    if (assetsData.length === 0) {
      // Use fallback data for custom assets
      return positions.map(p => ({
        assetId: p.id,
        ticker: p.ticker,
        returns: Array(numDays).fill(0).map(() => (Math.random() - 0.5) * 0.04),
        dates: Array(numDays).fill(0).map((_, i) =>
          new Date(Date.now() - (numDays - i) * 24 * 60 * 60 * 1000)
        ),
        annualizedVolatility: 0.2,
        meanReturn: 0.08,
      }));
    }

    const priceHistory = generateHistoricalPrices(assetsData, numDays);
    return calculateReturnsFromPrices(positions, priceHistory);
  }, [positions, parameters.historicalPeriod]);

  // Main calculation
  const calculate = useCallback(async () => {
    if (positions.length === 0) {
      setError('Please add at least one position to calculate VaR');
      return;
    }

    setIsCalculating(true);
    setError(null);
    setCalculationProgress(0);

    try {
      // Generate historical data
      setCalculationProgress(10);
      const returns = generateHistoricalData();
      setAssetReturns(returns);
      setCalculationProgress(30);

      // Setup calculator
      calculator.setPositions(positions);
      calculator.setAssetReturns(returns);
      setCalculationProgress(50);

      // Calculate VaR
      const varResult = calculator.calculateVaR(
        parameters.method,
        parameters.confidenceLevel,
        parameters.timeHorizon,
        {
          numSimulations: parameters.numSimulations,
          stressScenarios: STRESS_SCENARIOS,
        }
      );

      setCalculationProgress(90);
      setResult(varResult);
      setCalculationProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed');
      console.error('VaR calculation error:', err);
    } finally {
      setIsCalculating(false);
    }
  }, [positions, parameters, calculator, generateHistoricalData]);

  // Compare all methods
  const compareAllMethods = useCallback(async () => {
    if (positions.length === 0) {
      setError('Please add at least one position to calculate VaR');
      return;
    }

    setIsCalculating(true);
    setError(null);
    setCalculationProgress(0);

    try {
      // Generate historical data
      setCalculationProgress(10);
      const returns = generateHistoricalData();
      setAssetReturns(returns);
      setCalculationProgress(20);

      // Setup calculator
      calculator.setPositions(positions);
      calculator.setAssetReturns(returns);

      // Calculate Historical VaR
      setCalculationProgress(30);
      const historical = calculator.calculateVaR(
        'historical',
        parameters.confidenceLevel,
        parameters.timeHorizon
      );

      // Calculate Var-Cov VaR
      setCalculationProgress(50);
      const varianceCovariance = calculator.calculateVaR(
        'variance-covariance',
        parameters.confidenceLevel,
        parameters.timeHorizon
      );

      // Calculate Monte Carlo VaR
      setCalculationProgress(70);
      const monteCarlo = calculator.calculateVaR(
        'monte-carlo',
        parameters.confidenceLevel,
        parameters.timeHorizon,
        { numSimulations: parameters.numSimulations }
      );

      setCalculationProgress(100);
      setComparisonResults({ historical, varianceCovariance, monteCarlo });
      setResult(historical); // Set historical as primary result
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed');
      console.error('VaR comparison error:', err);
    } finally {
      setIsCalculating(false);
    }
  }, [positions, parameters, calculator, generateHistoricalData]);

  return {
    // Portfolio management
    positions,
    addPosition,
    removePosition,
    updatePosition,
    clearPositions,
    loadTemplate,

    // Parameters
    parameters,
    setParameters,

    // Calculation
    result,
    isCalculating,
    error,
    calculate,
    calculationProgress,

    // Comparison mode
    comparisonResults,
    compareAllMethods,

    // Portfolio summary
    portfolioValue,
    portfolioSummary,

    // Available data
    availableAssets: ASSET_UNIVERSE,
    templates: PORTFOLIO_TEMPLATES,
    stressScenarios: STRESS_SCENARIOS,
  };
}
