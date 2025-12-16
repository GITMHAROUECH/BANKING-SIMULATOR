/**
 * Historical VaR Calculation
 * Non-parametric approach using actual historical returns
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
  percentile,
  mean,
  standardDeviation,
  skewness,
  kurtosis,
  scaleVaR,
  createHistogramBins,
  expectedShortfallFromSorted,
  sum,
} from './utils/statistics';
import { buildCorrelationMatrix, buildCovarianceMatrix } from './utils/correlation';
import { applyStressScenario, STRESS_SCENARIOS } from './data-generator';

export interface HistoricalVaRParams {
  positions: Position[];
  assetReturns: AssetReturns[];
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  stressScenarios?: StressScenario[];
}

/**
 * Calculate Historical VaR
 * Uses actual historical returns to estimate risk
 */
export function calculateHistoricalVaR(params: HistoricalVaRParams): VaRResult {
  const startTime = performance.now();

  const {
    positions,
    assetReturns,
    confidenceLevel,
    timeHorizon,
    stressScenarios = STRESS_SCENARIOS,
  } = params;

  // Calculate portfolio value
  const positionValues = positions.map(p => p.quantity * p.currentPrice);
  const portfolioValue = sum(positionValues);
  const weights = positionValues.map(v => v / portfolioValue);

  // Get minimum number of returns available
  const minReturns = Math.min(...assetReturns.map(ar => ar.returns.length));

  // Calculate portfolio returns for each historical day
  const portfolioReturns: number[] = [];
  for (let i = 0; i < minReturns; i++) {
    let dailyReturn = 0;
    for (let j = 0; j < positions.length; j++) {
      const assetReturn = assetReturns.find(ar => ar.assetId === positions[j].id);
      if (assetReturn && i < assetReturn.returns.length) {
        dailyReturn += weights[j] * assetReturn.returns[i];
      }
    }
    portfolioReturns.push(dailyReturn);
  }

  // Convert returns to P&L
  const portfolioPnL = portfolioReturns.map(r => portfolioValue * r);

  // Sort P&L for percentile calculation (ascending = losses first)
  const sortedPnL = [...portfolioPnL].sort((a, b) => a - b);

  // Calculate VaR at confidence level
  const varPercentile = (1 - confidenceLevel) * 100;
  const var1Day = -percentile(sortedPnL, varPercentile);

  // Scale to time horizon
  const varScaled = scaleVaR(var1Day, timeHorizon);

  // Calculate Expected Shortfall
  const es1Day = -expectedShortfallFromSorted(sortedPnL, confidenceLevel);
  const esScaled = scaleVaR(es1Day, timeHorizon);

  // Calculate Component VaR
  const componentVaR = calculateComponentVaR(
    positions,
    assetReturns,
    weights,
    portfolioValue,
    varScaled,
    confidenceLevel
  );

  // Calculate Marginal VaR
  const marginalVaR = calculateMarginalVaR(
    positions,
    assetReturns,
    weights,
    portfolioValue,
    confidenceLevel,
    timeHorizon
  );

  // Calculate Incremental VaR
  const incrementalVaR = calculateIncrementalVaR(
    positions,
    assetReturns,
    weights,
    portfolioValue,
    confidenceLevel,
    timeHorizon
  );

  // Calculate undiversified VaR (sum of individual VaRs)
  const individualVaRs = positions.map((position, i) => {
    const assetReturn = assetReturns.find(ar => ar.assetId === position.id);
    if (!assetReturn) return 0;

    const assetPnL = assetReturn.returns.map(r => positionValues[i] * r);
    const sortedAssetPnL = [...assetPnL].sort((a, b) => a - b);
    const assetVar = -percentile(sortedAssetPnL, varPercentile);
    return scaleVaR(assetVar, timeHorizon);
  });

  const undiversifiedVaR = sum(individualVaRs);
  const diversificationBenefit = undiversifiedVaR - varScaled;

  // Build distribution data
  const distribution = buildDistributionData(sortedPnL, varScaled, esScaled, timeHorizon);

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
    diversificationBenefitPercent: diversificationBenefit / undiversifiedVaR,
    distribution,
    correlationMatrix,
    stressTestResults,
    method: 'historical',
    confidenceLevel,
    timeHorizon,
    calculationTime,
    calculatedAt: new Date(),
  };
}

/**
 * Calculate Component VaR - contribution of each asset to total VaR
 */
function calculateComponentVaR(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  portfolioValue: number,
  totalVaR: number,
  confidenceLevel: ConfidenceLevel
): ComponentVaR[] {
  // Build covariance matrix
  const covMatrix = buildCovarianceMatrix(assetReturns);
  const n = positions.length;

  // Calculate portfolio variance
  let portfolioVariance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      portfolioVariance += weights[i] * weights[j] * covMatrix[i][j];
    }
  }
  const portfolioStd = Math.sqrt(portfolioVariance);

  // Component VaR = weight_i * cov(r_i, r_p) / std(r_p) * VaR
  return positions.map((position, i) => {
    // Calculate covariance of asset i with portfolio
    let covWithPortfolio = 0;
    for (let j = 0; j < n; j++) {
      covWithPortfolio += weights[j] * covMatrix[i][j];
    }

    const beta = portfolioStd > 0 ? covWithPortfolio / portfolioVariance : 0;
    const componentVar = weights[i] * beta * totalVaR;

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      componentVaR: Math.abs(componentVar),
      percentContribution: Math.abs(componentVar) / totalVaR,
      weight: weights[i],
    };
  });
}

/**
 * Calculate Marginal VaR - sensitivity of VaR to small position changes
 */
function calculateMarginalVaR(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  portfolioValue: number,
  confidenceLevel: ConfidenceLevel,
  timeHorizon: TimeHorizon
): MarginalVaR[] {
  const covMatrix = buildCovarianceMatrix(assetReturns);
  const n = positions.length;

  // Calculate portfolio variance and std
  let portfolioVariance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      portfolioVariance += weights[i] * weights[j] * covMatrix[i][j];
    }
  }
  const portfolioStd = Math.sqrt(portfolioVariance);

  // Z-score for confidence level (approximation for historical)
  const zScores: Record<number, number> = {
    0.90: 1.28,
    0.95: 1.645,
    0.99: 2.326,
    0.995: 2.576,
  };
  const zScore = zScores[confidenceLevel] || 1.645;

  return positions.map((position, i) => {
    // Marginal VaR = dVaR/dw_i * (1/V) = z * cov(r_i, r_p) / std(r_p)
    let covWithPortfolio = 0;
    for (let j = 0; j < n; j++) {
      covWithPortfolio += weights[j] * covMatrix[i][j];
    }

    const marginalVaR = portfolioStd > 0
      ? zScore * (covWithPortfolio / portfolioStd) * Math.sqrt(timeHorizon) * portfolioValue
      : 0;

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      marginalVaR: marginalVaR,
      marginalVaRPercent: marginalVaR / portfolioValue,
    };
  });
}

/**
 * Calculate Incremental VaR - impact of removing entire position
 */
function calculateIncrementalVaR(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  portfolioValue: number,
  confidenceLevel: ConfidenceLevel,
  timeHorizon: TimeHorizon
): IncrementalVaR[] {
  const varPercentile = (1 - confidenceLevel) * 100;

  // Calculate current portfolio VaR
  const minReturns = Math.min(...assetReturns.map(ar => ar.returns.length));
  const currentPortfolioReturns: number[] = [];

  for (let i = 0; i < minReturns; i++) {
    let dailyReturn = 0;
    for (let j = 0; j < positions.length; j++) {
      const assetReturn = assetReturns.find(ar => ar.assetId === positions[j].id);
      if (assetReturn && i < assetReturn.returns.length) {
        dailyReturn += weights[j] * assetReturn.returns[i];
      }
    }
    currentPortfolioReturns.push(dailyReturn);
  }

  const currentSortedPnL = currentPortfolioReturns
    .map(r => portfolioValue * r)
    .sort((a, b) => a - b);
  const currentVaR = -scaleVaR(percentile(currentSortedPnL, varPercentile), timeHorizon);

  return positions.map((position, excludeIndex) => {
    // Calculate portfolio VaR without this position
    const remainingPositions = positions.filter((_, i) => i !== excludeIndex);
    const remainingValues = remainingPositions.map(p => p.quantity * p.currentPrice);
    const remainingPortfolioValue = sum(remainingValues);

    if (remainingPortfolioValue === 0) {
      return {
        assetId: position.id,
        ticker: position.ticker,
        name: position.name,
        incrementalVaR: currentVaR,
        incrementalVaRPercent: 1,
      };
    }

    const remainingWeights = remainingValues.map(v => v / remainingPortfolioValue);

    // Calculate returns without this position
    const excludedReturns: number[] = [];
    for (let i = 0; i < minReturns; i++) {
      let dailyReturn = 0;
      let weightIdx = 0;
      for (let j = 0; j < positions.length; j++) {
        if (j === excludeIndex) continue;
        const assetReturn = assetReturns.find(ar => ar.assetId === positions[j].id);
        if (assetReturn && i < assetReturn.returns.length) {
          dailyReturn += remainingWeights[weightIdx] * assetReturn.returns[i];
        }
        weightIdx++;
      }
      excludedReturns.push(dailyReturn);
    }

    const excludedSortedPnL = excludedReturns
      .map(r => remainingPortfolioValue * r)
      .sort((a, b) => a - b);
    const excludedVaR = -scaleVaR(percentile(excludedSortedPnL, varPercentile), timeHorizon);

    // Incremental VaR = VaR with position - VaR without position
    const incrementalVaR = currentVaR - excludedVaR;

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      incrementalVaR: incrementalVaR,
      incrementalVaRPercent: incrementalVaR / currentVaR,
    };
  });
}

/**
 * Build distribution data for visualization
 */
function buildDistributionData(
  sortedPnL: number[],
  var_: number,
  es: number,
  timeHorizon: TimeHorizon
): DistributionData {
  const numBins = 50;
  const bins = createHistogramBins(sortedPnL, numBins);
  const totalCount = sortedPnL.length;

  // Scale for time horizon
  const scaledPnL = sortedPnL.map(p => p * Math.sqrt(timeHorizon));

  const distributionBins: DistributionBin[] = bins.map(bin => ({
    start: bin.start * Math.sqrt(timeHorizon),
    end: bin.end * Math.sqrt(timeHorizon),
    count: bin.count,
    frequency: bin.count / totalCount,
    isBeyondVaR: bin.end < -var_,
  }));

  return {
    bins: distributionBins,
    mean: mean(scaledPnL),
    stdDev: standardDeviation(scaledPnL),
    skewness: skewness(scaledPnL),
    kurtosis: kurtosis(scaledPnL),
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
