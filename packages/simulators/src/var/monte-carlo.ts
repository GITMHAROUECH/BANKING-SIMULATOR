/**
 * Monte Carlo VaR Calculation
 * Simulation-based approach for complex portfolios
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
  percentile,
  skewness,
  kurtosis,
  generateCorrelatedNormals,
  expectedShortfallFromSorted,
  sum,
  createHistogramBins,
} from './utils/statistics';
import { buildCorrelationMatrix, buildCovarianceMatrix } from './utils/correlation';
import { applyStressScenario, STRESS_SCENARIOS } from './data-generator';

export interface MonteCarloParams {
  positions: Position[];
  assetReturns: AssetReturns[];
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  numSimulations: number;
  stressScenarios?: StressScenario[];
}

/**
 * Calculate Monte Carlo VaR
 * Simulates thousands of possible price paths to estimate risk
 */
export function calculateMonteCarloVaR(params: MonteCarloParams): VaRResult {
  const startTime = performance.now();

  const {
    positions,
    assetReturns,
    confidenceLevel,
    timeHorizon,
    numSimulations,
    stressScenarios = STRESS_SCENARIOS,
  } = params;

  // Calculate portfolio value and weights
  const positionValues = positions.map(p => p.quantity * p.currentPrice);
  const portfolioValue = sum(positionValues);
  const weights = positionValues.map(v => v / portfolioValue);

  // Build covariance matrix and correlation matrix
  const covMatrix = buildCovarianceMatrix(assetReturns);
  const corrMatrix = buildCorrelationMatrix(assetReturns);

  // Extract mean returns and volatilities
  const meanReturns = assetReturns.map(ar => ar.meanReturn / 252); // Daily mean
  const volatilities = assetReturns.map(ar => {
    const dailyVol = standardDeviation(ar.returns);
    return dailyVol;
  });

  // Build correlation matrix for simulation
  const n = positions.length;
  const simCorrMatrix: number[][] = corrMatrix.matrix;

  // Run Monte Carlo simulation
  const { portfolioPnL, assetPnLs } = runSimulation(
    portfolioValue,
    weights,
    meanReturns,
    volatilities,
    simCorrMatrix,
    timeHorizon,
    numSimulations
  );

  // Sort P&L for percentile calculation (ascending = losses first)
  const sortedPnL = [...portfolioPnL].sort((a, b) => a - b);

  // Calculate VaR at confidence level
  const varPercentile = (1 - confidenceLevel) * 100;
  const varScaled = -percentile(sortedPnL, varPercentile);

  // Calculate Expected Shortfall
  const esScaled = -expectedShortfallFromSorted(sortedPnL, confidenceLevel);

  // Calculate Component VaR from simulations
  const componentVaR = calculateComponentVaRMC(
    positions,
    assetPnLs,
    portfolioPnL,
    varScaled
  );

  // Calculate Marginal VaR
  const marginalVaR = calculateMarginalVaRMC(
    positions,
    assetReturns,
    weights,
    covMatrix,
    portfolioValue,
    varScaled,
    timeHorizon
  );

  // Calculate Incremental VaR
  const incrementalVaR = calculateIncrementalVaRMC(
    positions,
    assetReturns,
    weights,
    portfolioValue,
    confidenceLevel,
    timeHorizon,
    numSimulations,
    varScaled
  );

  // Calculate undiversified VaR
  const undiversifiedVaR = calculateUndiversifiedVaRMC(
    positions,
    assetPnLs,
    confidenceLevel
  );

  const diversificationBenefit = undiversifiedVaR - varScaled;

  // Build distribution data
  const distribution = buildDistributionDataMC(sortedPnL, varScaled, esScaled);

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
    correlationMatrix: corrMatrix,
    stressTestResults,
    method: 'monte-carlo',
    confidenceLevel,
    timeHorizon,
    calculationTime,
    calculatedAt: new Date(),
  };
}

/**
 * Run Monte Carlo simulation
 */
function runSimulation(
  portfolioValue: number,
  weights: number[],
  meanReturns: number[],
  volatilities: number[],
  corrMatrix: number[][],
  timeHorizon: number,
  numSimulations: number
): { portfolioPnL: number[]; assetPnLs: number[][] } {
  const n = weights.length;
  const portfolioPnL: number[] = [];
  const assetPnLs: number[][] = Array(n).fill(null).map(() => []);

  // Generate all correlated random samples at once for efficiency
  const allSamples = generateCorrelatedNormals(corrMatrix, numSimulations * timeHorizon);

  let sampleIndex = 0;

  for (let sim = 0; sim < numSimulations; sim++) {
    // Initialize cumulative returns for this simulation
    const cumulativeReturns = Array(n).fill(0);

    // Simulate each day in the horizon
    for (let day = 0; day < timeHorizon; day++) {
      const correlatedNormals = allSamples[sampleIndex++];

      for (let i = 0; i < n; i++) {
        // GBM: r = μdt + σ√dt × Z
        const dailyReturn = meanReturns[i] + volatilities[i] * correlatedNormals[i];
        cumulativeReturns[i] += dailyReturn;
      }
    }

    // Calculate portfolio return for this simulation
    let portfolioReturn = 0;
    for (let i = 0; i < n; i++) {
      portfolioReturn += weights[i] * cumulativeReturns[i];
      assetPnLs[i].push(portfolioValue * weights[i] * cumulativeReturns[i]);
    }

    portfolioPnL.push(portfolioValue * portfolioReturn);
  }

  return { portfolioPnL, assetPnLs };
}

/**
 * Calculate Component VaR from Monte Carlo results
 */
function calculateComponentVaRMC(
  positions: Position[],
  assetPnLs: number[][],
  portfolioPnL: number[],
  totalVaR: number
): ComponentVaR[] {
  const n = positions.length;
  const numSims = portfolioPnL.length;

  // Calculate position values and weights
  const positionValues = positions.map(p => p.quantity * p.currentPrice);
  const portfolioValue = sum(positionValues);
  const weights = positionValues.map(v => v / portfolioValue);

  return positions.map((position, i) => {
    // Calculate covariance of asset i P&L with portfolio P&L
    const assetPnL = assetPnLs[i];
    const meanAsset = mean(assetPnL);
    const meanPort = mean(portfolioPnL);

    let cov = 0;
    for (let j = 0; j < numSims; j++) {
      cov += (assetPnL[j] - meanAsset) * (portfolioPnL[j] - meanPort);
    }
    cov /= (numSims - 1);

    const portVariance = portfolioPnL.reduce((acc, p) =>
      acc + Math.pow(p - meanPort, 2), 0) / (numSims - 1);

    // Component VaR based on contribution to variance
    const componentVar = portVariance > 0
      ? Math.abs(cov / portVariance) * totalVaR
      : totalVaR * weights[i];

    return {
      assetId: position.id,
      ticker: position.ticker,
      name: position.name,
      componentVaR: componentVar,
      percentContribution: componentVar / totalVaR,
      weight: weights[i],
    };
  });
}

/**
 * Calculate Marginal VaR (analytical approximation)
 */
function calculateMarginalVaRMC(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  covMatrix: number[][],
  portfolioValue: number,
  totalVaR: number,
  timeHorizon: number
): MarginalVaR[] {
  const n = positions.length;

  // Calculate portfolio variance
  let portVariance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      portVariance += weights[i] * weights[j] * covMatrix[i][j];
    }
  }
  const portStd = Math.sqrt(portVariance * timeHorizon);

  return positions.map((position, i) => {
    // Calculate covariance with portfolio
    let covWithPortfolio = 0;
    for (let j = 0; j < n; j++) {
      covWithPortfolio += weights[j] * covMatrix[i][j];
    }

    // Marginal VaR approximation
    const marginalVaR = portStd > 0
      ? (totalVaR / portStd) * (covWithPortfolio * Math.sqrt(timeHorizon) / portStd)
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
 * Calculate Incremental VaR using Monte Carlo
 */
function calculateIncrementalVaRMC(
  positions: Position[],
  assetReturns: AssetReturns[],
  weights: number[],
  portfolioValue: number,
  confidenceLevel: ConfidenceLevel,
  timeHorizon: TimeHorizon,
  numSimulations: number,
  currentVaR: number
): IncrementalVaR[] {
  // For efficiency, we use a simplified calculation based on Component VaR
  // Full recalculation for each asset would be too slow
  const n = positions.length;
  const covMatrix = buildCovarianceMatrix(assetReturns);

  // Calculate portfolio variance
  let portVariance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      portVariance += weights[i] * weights[j] * covMatrix[i][j];
    }
  }

  return positions.map((position, excludeIndex) => {
    // Estimate VaR contribution of this position
    // Using analytical approximation for speed
    const positionValues = positions.map(p => p.quantity * p.currentPrice);
    const remainingValue = positionValues.reduce((acc, v, i) =>
      i === excludeIndex ? acc : acc + v, 0);

    if (remainingValue === 0) {
      return {
        assetId: position.id,
        ticker: position.ticker,
        name: position.name,
        incrementalVaR: currentVaR,
        incrementalVaRPercent: 1,
      };
    }

    // Build remaining weights and covariance matrix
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

    // Calculate remaining portfolio variance
    let remainingVariance = 0;
    for (let i = 0; i < normalizedWeights.length; i++) {
      for (let j = 0; j < normalizedWeights.length; j++) {
        remainingVariance += normalizedWeights[i] * normalizedWeights[j] *
          remainingCovMatrix[i][j];
      }
    }

    // Estimate VaR reduction ratio
    const varianceRatio = portVariance > 0
      ? Math.sqrt(remainingVariance / portVariance)
      : 1;
    const valueRatio = remainingValue / portfolioValue;

    const varWithout = currentVaR * varianceRatio * valueRatio;
    const incrementalVaR = currentVaR - varWithout;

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
 * Calculate undiversified VaR from simulated asset P&Ls
 */
function calculateUndiversifiedVaRMC(
  positions: Position[],
  assetPnLs: number[][],
  confidenceLevel: ConfidenceLevel
): number {
  const varPercentile = (1 - confidenceLevel) * 100;

  let totalVaR = 0;
  for (let i = 0; i < positions.length; i++) {
    const sortedAssetPnL = [...assetPnLs[i]].sort((a, b) => a - b);
    const assetVaR = -percentile(sortedAssetPnL, varPercentile);
    totalVaR += assetVaR;
  }

  return totalVaR;
}

/**
 * Build distribution data from Monte Carlo results
 */
function buildDistributionDataMC(
  sortedPnL: number[],
  var_: number,
  es: number
): DistributionData {
  const numBins = 50;
  const bins = createHistogramBins(sortedPnL, numBins);
  const totalCount = sortedPnL.length;

  const distributionBins: DistributionBin[] = bins.map(bin => ({
    start: bin.start,
    end: bin.end,
    count: bin.count,
    frequency: bin.count / totalCount,
    isBeyondVaR: bin.end < -var_,
  }));

  return {
    bins: distributionBins,
    mean: mean(sortedPnL),
    stdDev: standardDeviation(sortedPnL),
    skewness: skewness(sortedPnL),
    kurtosis: kurtosis(sortedPnL),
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

/**
 * Calculate rolling VaR over time (useful for backtesting visualization)
 */
export function calculateRollingVaR(
  positions: Position[],
  assetReturns: AssetReturns[],
  confidenceLevel: ConfidenceLevel,
  windowSize: number = 252
): { date: Date; var_: number; varPercent: number }[] {
  const positionValues = positions.map(p => p.quantity * p.currentPrice);
  const portfolioValue = sum(positionValues);
  const weights = positionValues.map(v => v / portfolioValue);

  const minReturns = Math.min(...assetReturns.map(ar => ar.returns.length));
  const rollingVaR: { date: Date; var_: number; varPercent: number }[] = [];

  for (let end = windowSize; end <= minReturns; end++) {
    // Calculate portfolio returns for this window
    const windowReturns: number[] = [];

    for (let i = end - windowSize; i < end; i++) {
      let dailyReturn = 0;
      for (let j = 0; j < positions.length; j++) {
        const assetReturn = assetReturns.find(ar => ar.assetId === positions[j].id);
        if (assetReturn && i < assetReturn.returns.length) {
          dailyReturn += weights[j] * assetReturn.returns[i];
        }
      }
      windowReturns.push(dailyReturn);
    }

    // Calculate VaR for this window
    const windowPnL = windowReturns.map(r => portfolioValue * r);
    const sortedPnL = [...windowPnL].sort((a, b) => a - b);
    const varPercentile = (1 - confidenceLevel) * 100;
    const var_ = -percentile(sortedPnL, varPercentile);

    // Get date (approximate)
    const baseDate = assetReturns[0]?.dates[end - 1] || new Date();

    rollingVaR.push({
      date: baseDate,
      var_: var_,
      varPercent: var_ / portfolioValue,
    });
  }

  return rollingVaR;
}
