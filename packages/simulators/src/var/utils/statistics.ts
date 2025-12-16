/**
 * Statistical Utilities for VaR Calculations
 * Professional-grade statistical functions
 */

/**
 * Calculate the mean of an array of numbers
 */
export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

/**
 * Calculate the variance of an array of numbers
 * @param sample - If true, use sample variance (n-1), else population variance (n)
 */
export function variance(values: number[], sample: boolean = true): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return 0;

  const avg = mean(values);
  const squaredDiffs = values.map(val => Math.pow(val - avg, 2));
  const divisor = sample ? values.length - 1 : values.length;
  return squaredDiffs.reduce((sum, val) => sum + val, 0) / divisor;
}

/**
 * Calculate the standard deviation
 */
export function standardDeviation(values: number[], sample: boolean = true): number {
  return Math.sqrt(variance(values, sample));
}

/**
 * Calculate covariance between two arrays
 */
export function covariance(x: number[], y: number[], sample: boolean = true): number {
  if (x.length !== y.length) {
    throw new Error('Arrays must have the same length');
  }
  if (x.length === 0) return 0;

  const meanX = mean(x);
  const meanY = mean(y);
  const products = x.map((xi, i) => (xi - meanX) * (y[i] - meanY));
  const divisor = sample ? x.length - 1 : x.length;
  return products.reduce((sum, val) => sum + val, 0) / divisor;
}

/**
 * Calculate Pearson correlation coefficient
 */
export function correlation(x: number[], y: number[]): number {
  const cov = covariance(x, y);
  const stdX = standardDeviation(x);
  const stdY = standardDeviation(y);

  if (stdX === 0 || stdY === 0) return 0;
  return cov / (stdX * stdY);
}

/**
 * Calculate percentile of an array
 * @param values - Array of values
 * @param p - Percentile (0-100)
 */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  if (p < 0 || p > 100) {
    throw new Error('Percentile must be between 0 and 100');
  }

  const sorted = [...values].sort((a, b) => a - b);

  if (p === 0) return sorted[0];
  if (p === 100) return sorted[sorted.length - 1];

  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  if (lower === upper) {
    return sorted[lower];
  }

  // Linear interpolation
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

/**
 * Calculate skewness (third standardized moment)
 */
export function skewness(values: number[]): number {
  if (values.length < 3) return 0;

  const n = values.length;
  const avg = mean(values);
  const std = standardDeviation(values, false);

  if (std === 0) return 0;

  const sum = values.reduce((acc, val) => acc + Math.pow((val - avg) / std, 3), 0);
  return (n / ((n - 1) * (n - 2))) * sum;
}

/**
 * Calculate excess kurtosis (fourth standardized moment - 3)
 */
export function kurtosis(values: number[]): number {
  if (values.length < 4) return 0;

  const n = values.length;
  const avg = mean(values);
  const std = standardDeviation(values, false);

  if (std === 0) return 0;

  const sum = values.reduce((acc, val) => acc + Math.pow((val - avg) / std, 4), 0);
  const rawKurtosis = (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3)) * sum;
  const correction = (3 * Math.pow(n - 1, 2)) / ((n - 2) * (n - 3));

  return rawKurtosis - correction;
}

/**
 * Standard normal quantile (inverse CDF) - Approximation using rational approximation
 * Based on Abramowitz and Stegun approximation
 */
export function normalQuantile(p: number): number {
  if (p <= 0 || p >= 1) {
    throw new Error('Probability must be between 0 and 1 (exclusive)');
  }

  // Coefficients for rational approximation
  const a = [
    -3.969683028665376e+01,
    2.209460984245205e+02,
    -2.759285104469687e+02,
    1.383577518672690e+02,
    -3.066479806614716e+01,
    2.506628277459239e+00,
  ];

  const b = [
    -5.447609879822406e+01,
    1.615858368580409e+02,
    -1.556989798598866e+02,
    6.680131188771972e+01,
    -1.328068155288572e+01,
  ];

  const c = [
    -7.784894002430293e-03,
    -3.223964580411365e-01,
    -2.400758277161838e+00,
    -2.549732539343734e+00,
    4.374664141464968e+00,
    2.938163982698783e+00,
  ];

  const d = [
    7.784695709041462e-03,
    3.224671290700398e-01,
    2.445134137142996e+00,
    3.754408661907416e+00,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  let q: number;
  let r: number;

  if (p < pLow) {
    // Rational approximation for lower region
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
           ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= pHigh) {
    // Rational approximation for central region
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
           (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    // Rational approximation for upper region
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
            ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
}

/**
 * Standard normal CDF (cumulative distribution function)
 */
export function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return 0.5 * (1.0 + sign * y);
}

/**
 * Standard normal PDF (probability density function)
 */
export function normalPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/**
 * Generate standard normal random variable using Box-Muller transform
 */
export function randomNormal(): number {
  let u1 = Math.random();
  let u2 = Math.random();

  // Avoid log(0)
  while (u1 === 0) u1 = Math.random();

  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Generate array of correlated normal random variables
 * Uses Cholesky decomposition
 */
export function generateCorrelatedNormals(
  correlationMatrix: number[][],
  numSamples: number
): number[][] {
  const n = correlationMatrix.length;
  const cholesky = choleskyDecomposition(correlationMatrix);
  const samples: number[][] = [];

  for (let i = 0; i < numSamples; i++) {
    // Generate independent standard normals
    const z = Array(n).fill(0).map(() => randomNormal());

    // Apply Cholesky decomposition to induce correlation
    const correlated = Array(n).fill(0);
    for (let j = 0; j < n; j++) {
      for (let k = 0; k <= j; k++) {
        correlated[j] += cholesky[j][k] * z[k];
      }
    }
    samples.push(correlated);
  }

  return samples;
}

/**
 * Cholesky decomposition of a positive-definite matrix
 */
export function choleskyDecomposition(matrix: number[][]): number[][] {
  const n = matrix.length;
  const L: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;

      if (i === j) {
        for (let k = 0; k < j; k++) {
          sum += L[j][k] * L[j][k];
        }
        const diag = matrix[j][j] - sum;
        // Handle numerical issues with near-zero values
        L[j][j] = diag > 0 ? Math.sqrt(diag) : 0;
      } else {
        for (let k = 0; k < j; k++) {
          sum += L[i][k] * L[j][k];
        }
        L[i][j] = L[j][j] !== 0 ? (matrix[i][j] - sum) / L[j][j] : 0;
      }
    }
  }

  return L;
}

/**
 * Calculate log returns from prices
 */
export function logReturns(prices: number[]): number[] {
  if (prices.length < 2) return [];

  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] > 0 && prices[i] > 0) {
      returns.push(Math.log(prices[i] / prices[i - 1]));
    }
  }
  return returns;
}

/**
 * Calculate simple returns from prices
 */
export function simpleReturns(prices: number[]): number[] {
  if (prices.length < 2) return [];

  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] > 0) {
      returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
    }
  }
  return returns;
}

/**
 * Annualize volatility from daily returns
 * @param dailyVol - Daily volatility (standard deviation)
 * @param tradingDays - Number of trading days per year (default 252)
 */
export function annualizeVolatility(dailyVol: number, tradingDays: number = 252): number {
  return dailyVol * Math.sqrt(tradingDays);
}

/**
 * Scale VaR to different time horizons using square root of time rule
 */
export function scaleVaR(var1Day: number, targetDays: number): number {
  return var1Day * Math.sqrt(targetDays);
}

/**
 * Create histogram bins for distribution visualization
 */
export function createHistogramBins(
  values: number[],
  numBins: number = 50
): { start: number; end: number; count: number }[] {
  if (values.length === 0) return [];

  const min = Math.min(...values);
  const max = Math.max(...values);
  const binWidth = (max - min) / numBins;

  const bins = Array(numBins).fill(null).map((_, i) => ({
    start: min + i * binWidth,
    end: min + (i + 1) * binWidth,
    count: 0,
  }));

  values.forEach(val => {
    const binIndex = Math.min(Math.floor((val - min) / binWidth), numBins - 1);
    if (binIndex >= 0 && binIndex < numBins) {
      bins[binIndex].count++;
    }
  });

  return bins;
}

/**
 * Calculate Expected Shortfall (Conditional VaR) from sorted losses
 */
export function expectedShortfallFromSorted(
  sortedLosses: number[],
  confidenceLevel: number
): number {
  const n = sortedLosses.length;
  const cutoffIndex = Math.floor(n * (1 - confidenceLevel));

  if (cutoffIndex === 0) return sortedLosses[0];

  // Average of all losses beyond VaR
  const tailLosses = sortedLosses.slice(0, cutoffIndex + 1);
  return mean(tailLosses);
}

/**
 * Matrix multiplication helper
 */
export function matrixMultiply(A: number[][], B: number[][]): number[][] {
  const rowsA = A.length;
  const colsA = A[0].length;
  const colsB = B[0].length;

  const result: number[][] = Array(rowsA).fill(null).map(() => Array(colsB).fill(0));

  for (let i = 0; i < rowsA; i++) {
    for (let j = 0; j < colsB; j++) {
      for (let k = 0; k < colsA; k++) {
        result[i][j] += A[i][k] * B[k][j];
      }
    }
  }

  return result;
}

/**
 * Vector-matrix multiplication (row vector * matrix)
 */
export function vectorMatrixMultiply(v: number[], M: number[][]): number[] {
  const n = M[0].length;
  const result = Array(n).fill(0);

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < v.length; i++) {
      result[j] += v[i] * M[i][j];
    }
  }

  return result;
}

/**
 * Calculate portfolio variance given weights and covariance matrix
 */
export function portfolioVariance(weights: number[], covMatrix: number[][]): number {
  const n = weights.length;
  let variance = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      variance += weights[i] * weights[j] * covMatrix[i][j];
    }
  }

  return variance;
}

/**
 * Sum array of numbers
 */
export function sum(values: number[]): number {
  return values.reduce((acc, val) => acc + val, 0);
}

/**
 * Weighted average
 */
export function weightedMean(values: number[], weights: number[]): number {
  if (values.length !== weights.length) {
    throw new Error('Values and weights must have the same length');
  }

  const totalWeight = sum(weights);
  if (totalWeight === 0) return 0;

  let weightedSum = 0;
  for (let i = 0; i < values.length; i++) {
    weightedSum += values[i] * weights[i];
  }

  return weightedSum / totalWeight;
}
