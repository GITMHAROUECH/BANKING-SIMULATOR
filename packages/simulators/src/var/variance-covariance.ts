/**
 * Variance-Covariance (Parametric) VaR Calculation
 * Assumes normally distributed returns
 */

import type {
  Position,
  AssetReturns,
  VaRResult,
  ConfidenceLevel,
  TimeHorizon,
  ComponentVaR,
  MarginalVaR,
  IncrementalVaR,
  DistributionData,
  DistributionBin,
  StressScenario,
  StressTestResult,
} from './types';
import {
  mean,
  standardDeviation,
  normalQuantile,
  normalPDF,
  portfolioVariance,
  sum,
  scaleVaR,
} from './utils/statistics';
import { buildCorrelationMatrix, buildCovarianceMatrix } from './utils/correlation';
import { applyStressScenario, STRESS_SCENARIOS } from './data-generator';

export interface VarCovParams {
  positions: Position[];
  assetReturns: AssetReturns[];
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  stressScenarios?: StressScenario[];
}

/**
 * Calculate Variance-Covariance VaR
 * Parametric approach assuming normal distribution
 * VaR = μ - σ × z_α where z_α is the quantile of standard normal
 */
export function calculateVarianceCovarianceVaR(params: VarCovParams): VaRResult {
  const startTime = performance.now();

  const {
    positions,
    assetReturns,
    confidenceLevel,
    timeHorizon,
    stressScenarios = STRESS_SCENARIOS,
  } = params;

  // Calculate portfolio value and weights
  const positionValues = positions.map(p => p.quantity * p.currentPrice);
  const portfolioValue = sum(positionValues);
  const weights = positionValues.map(v => v / portfolioValue);

  // Build covariance matrix
  const covMatrix = buildCovarianceMatrix(assetReturns);

  // Calculate portfolio variance and standard deviation
  const portVariance = portfolioVariance(weights, covMatrix);
  const portStd = Math.sqrt(portVariance);

  // Calculate portfolio mean return (weighted average of asset returns)
  const portMeanReturn = weights.reduce((acc, w, i) => {
    const assetReturn = assetReturns.find(ar => ar.assetId === positions[i].id);
    return acc + w * (assetReturn?.meanReturn || 0);
  }, 0);

  // Get z-score for confidence level (negative because we want the left tail)
  const zScore = -normalQuantile(1 - confidenceLevel);

  // Calculate 1-day VaR: VaR = V × (μ - σ × z_α)
  // For risk purposes, we usually assume μ = 0 for short horizons
  const var1Day = portfolioValue * portStd * zScore;

  // Scale to time horizon using square root of time rule
  const varScaled = scaleVaR(var1Day, timeHorizon);

  // Calculate Expected Shortfall (Conditional VaR)
  // ES = V × σ × φ(z_α) / (1 - α) for normal distribution
  const phiZAlpha = normalPDF(zScore);
  const es1Day = portfolioValue * portStd * phiZAlpha / (1 - confidenceLevel);
  const esScaled = scaleVaR(es1Day, timeHorizon);

  // Calculate Component VaR
  const componentVaR = calculateComponentVaRParametric(
    positions,
    assetReturns,
    weights,
    covMatrix,
    portfolioValue,
    portStd,
    zScore,
    timeHorizon
  );

  // Calculate Marginal VaR
  const marginalVaR = calculateMarginalVaRParametric(
    positions,
    assetReturns,
    weights,
    covMatrix,
    portfolioValue,
    portStd,
    zScore,
    timeHorizon
  );

  // Calculate Incremental VaR
  const incrementalVaR = calculateIncrementalVaRParametric(
    positions,
    assetReturns,
    weights,
    covMatrix,
    portfolioValue,
    portStd,
    zScore,
    timeHorizon,
    confidenceLevel
  );

  // Calculate undiversified VaR (sum of individual VaRs)
  const individualVaRs = positions.map((position, i) => {
    const assetReturn = assetReturns.find(ar => ar.assetId === position.id);
    if (!assetReturn) return 0;
    const assetStd = standardDeviation(assetReturn.returns);
    const assetVar = positionValues[i] * assetStd * zScore;
    return scaleVaR(assetVar, timeHorizon);
  });

  const undiversifiedVaR = sum(individualVaRs);
  const diversificationBenefit = undiversifiedVaR - varScaled;

  // Build distribution data (normal distribution)
  const distribution = buildNormalDistributionData(
    portfolioValue,
    portMeanReturn / 252 * timeHorizon, // Scaled mean
    portStd * Math.sqrt(timeHorizon),    // Scaled std
    varScaled,
    esScaled
  );

  // Build correlation matrix
  const correlationMatrix = buildCorrelationMatrix(assetReturns);

  // Stress test results
  const stressTestResults = stressScenarios.map(scenario =>
    calculateStressTestResult(positions, scenario)
  );

  const calculationTime = performance.now() - startTime;

  return {
    var: varScaled,
    varPercent: varScaled / portfolioValue,
    expectedShortfall: esScaled,
    expectedShortfallPercent: esScaled / portfolioValue,
    portfolioValue,
    componentVaR,
    marginalVaR,
    incrementalVaR,
    undiversifiedVaR,
    diversificationBenefit,
    diversificationBenefitPercent: undiversifiedVaR > 0
      ? diversificationBenefit / undiversifiedVaR
      : 0,
    distribution,
    correlationMatrix,
    stressTestResults,
    method: 'variance-covariance',
    confidenceLevel,
    timeHorizon,
    calculationTime,
    calculatedAt: new Date(),
  };
}

/**
 * Calculate Component VaR using parametric approach
 * Component VaR_i = w_i × (∂σ_p/∂w_i) × z_α × V
 */
function calculateComponentVaRParametric(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  covMatrix: number[][],
  portfolioValue: number,
  portStd: number,
  zScore: number,
  timeHorizon: TimeHorizon
): ComponentVaR[] {
  const n = positions.length;
  const scaledVaR = portfolioValue * portStd * zScore * Math.sqrt(timeHorizon);

  return positions.map((position, i) => {
    // Calculate covariance of asset i with portfolio
    let covWithPortfolio = 0;
    for (let j = 0; j < n; j++) {
      covWithPortfolio += weights[j] * covMatrix[i][j];
    }

    // Component VaR = w_i × cov(r_i, r_p) / σ_p × VaR
    const componentVar = portStd > 0
      ? weights[i] * (covWithPortfolio / portStd) * zScore * portfolioValue * Math.sqrt(timeHorizon)
      : 0;

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      componentVaR: Math.abs(componentVar),
      percentContribution: scaledVaR > 0 ? Math.abs(componentVar) / scaledVaR : 0,
      weight: weights[i],
    };
  });
}

/**
 * Calculate Marginal VaR using parametric approach
 * Marginal VaR_i = ∂VaR/∂V_i = z_α × cov(r_i, r_p) / σ_p
 */
function calculateMarginalVaRParametric(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  covMatrix: number[][],
  portfolioValue: number,
  portStd: number,
  zScore: number,
  timeHorizon: TimeHorizon
): MarginalVaR[] {
  const n = positions.length;

  return positions.map((position, i) => {
    // Calculate covariance of asset i with portfolio
    let covWithPortfolio = 0;
    for (let j = 0; j < n; j++) {
      covWithPortfolio += weights[j] * covMatrix[i][j];
    }

    // Marginal VaR = z × cov(r_i, r_p) / σ_p × √T
    const marginalVaR = portStd > 0
      ? zScore * (covWithPortfolio / portStd) * Math.sqrt(timeHorizon)
      : 0;

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      marginalVaR: marginalVaR * portfolioValue,
      marginalVaRPercent: marginalVaR,
    };
  });
}

/**
 * Calculate Incremental VaR using parametric approach
 * Recalculates portfolio VaR without each position
 */
function calculateIncrementalVaRParametric(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  covMatrix: number[][],
  portfolioValue: number,
  portStd: number,
  zScore: number,
  timeHorizon: TimeHorizon,
  confidenceLevel: ConfidenceLevel
): IncrementalVaR[] {
  const currentVaR = portfolioValue * portStd * zScore * Math.sqrt(timeHorizon);
  const n = positions.length;

  return positions.map((position, excludeIndex) => {
    // Calculate portfolio without this position
    const remainingWeights: number[] = [];
    const remainingCovMatrix: number[][] = [];

    for (let i = 0; i < n; i++) {
      if (i === excludeIndex) continue;

      remainingWeights.push(weights[i]);

      const row: number[] = [];
      for (let j = 0; j < n; j++) {
        if (j === excludeIndex) continue;
        row.push(covMatrix[i][j]);
      }
      remainingCovMatrix.push(row);
    }

    // Renormalize weights
    const totalWeight = sum(remainingWeights);
    const normalizedWeights = remainingWeights.map(w => w / (totalWeight || 1));

    // Calculate remaining portfolio value
    const positionValues = positions.map(p => p.quantity * p.currentPrice);
    const remainingValue = positionValues.reduce((acc, v, i) =>
      i === excludeIndex ? acc : acc + v, 0);

    // Calculate remaining portfolio variance
    const remainingVariance = portfolioVariance(normalizedWeights, remainingCovMatrix);
    const remainingStd = Math.sqrt(remainingVariance);

    // Calculate VaR without this position
    const varWithout = remainingValue * remainingStd * zScore * Math.sqrt(timeHorizon);

    // Incremental VaR = VaR with - VaR without
    const incrementalVaR = currentVaR - varWithout;

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      incrementalVaR: incrementalVaR,
      incrementalVaRPercent: currentVaR > 0 ? incrementalVaR / currentVaR : 0,
    };
  });
}

/**
 * Build normal distribution data for visualization
 */
function buildNormalDistributionData(
  portfolioValue: number,
  meanPnL: number,
  stdPnL: number,
  var_: number,
  es: number
): DistributionData {
  const numBins = 50;

  // Generate range: mean ± 4 standard deviations
  const minPnL = portfolioValue * meanPnL - 4 * portfolioValue * stdPnL;
  const maxPnL = portfolioValue * meanPnL + 4 * portfolioValue * stdPnL;
  const binWidth = (maxPnL - minPnL) / numBins;

  const bins: DistributionBin[] = [];

  for (let i = 0; i < numBins; i++) {
    const start = minPnL + i * binWidth;
    const end = start + binWidth;
    const midpoint = (start + end) / 2;

    // Normal PDF value at midpoint (scaled)
    const z = (midpoint - portfolioValue * meanPnL) / (portfolioValue * stdPnL);
    const frequency = normalPDF(z) * binWidth / (portfolioValue * stdPnL);

    bins.push({
      start,
      end,
      count: Math.round(frequency * 10000), // Approximate count
      frequency,
      isBeyondVaR: end < -var_,
    });
  }

  return {
    bins,
    mean: portfolioValue * meanPnL,
    stdDev: portfolioValue * stdPnL,
    skewness: 0, // Normal distribution has 0 skewness
    kurtosis: 0, // Normal distribution has 0 excess kurtosis
    varCutoff: -var_,
    esCutoff: -es,
  };
}

/**
 * Calculate stress test result for a scenario
 */
function calculateStressTestResult(
  positions: Position[],
  scenario: StressScenario
): StressTestResult {
  const results = applyStressScenario(positions, scenario);
  const totalLoss = sum(results.map(r => r.loss));
  const portfolioValue = sum(positions.map(p => p.quantity * p.currentPrice));

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    portfolioLoss: totalLoss,
    portfolioLossPercent: totalLoss / portfolioValue,
    positionLosses: results.map(r => ({
      assetId: r.position.id,
      ticker: r.position.ticker,
      loss: r.loss,
      lossPercent: Math.abs(r.lossPercent),
    })),
  };
}
