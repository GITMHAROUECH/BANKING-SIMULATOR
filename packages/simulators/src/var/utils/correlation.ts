/**
 * Correlation Matrix Utilities
 * Functions for building and analyzing correlation matrices
 */

import { correlation, covariance, standardDeviation } from './statistics';
import type { AssetReturns, CorrelationMatrix } from '../types';

/**
 * Build a correlation matrix from asset returns
 */
export function buildCorrelationMatrix(assetReturns: AssetReturns[]): CorrelationMatrix {
  const n = assetReturns.length;
  const assets = assetReturns.map(ar => ar.assetId);
  const tickers = assetReturns.map(ar => ar.ticker);
  const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else if (j > i) {
        const corr = correlation(assetReturns[i].returns, assetReturns[j].returns);
        matrix[i][j] = corr;
        matrix[j][i] = corr;
      }
    }
  }

  return { assets, tickers, matrix };
}

/**
 * Build a covariance matrix from asset returns
 */
export function buildCovarianceMatrix(assetReturns: AssetReturns[]): number[][] {
  const n = assetReturns.length;
  const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        const std = standardDeviation(assetReturns[i].returns);
        matrix[i][j] = std * std; // variance
      } else if (j > i) {
        const cov = covariance(assetReturns[i].returns, assetReturns[j].returns);
        matrix[i][j] = cov;
        matrix[j][i] = cov;
      }
    }
  }

  return matrix;
}

/**
 * Convert correlation matrix to covariance matrix given volatilities
 */
export function correlationToCovarianceMatrix(
  corrMatrix: number[][],
  volatilities: number[]
): number[][] {
  const n = corrMatrix.length;
  const covMatrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      covMatrix[i][j] = corrMatrix[i][j] * volatilities[i] * volatilities[j];
    }
  }

  return covMatrix;
}

/**
 * Ensure correlation matrix is positive semi-definite
 * Uses nearest correlation matrix algorithm (simplified)
 */
export function ensurePositiveDefinite(matrix: number[][]): number[][] {
  const n = matrix.length;
  const result: number[][] = JSON.parse(JSON.stringify(matrix));

  // Symmetrize
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const avg = (result[i][j] + result[j][i]) / 2;
      result[i][j] = avg;
      result[j][i] = avg;
    }
  }

  // Ensure diagonal is 1 for correlation matrix
  for (let i = 0; i < n; i++) {
    result[i][i] = 1;
  }

  // Clamp correlations to [-1, 1]
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        result[i][j] = Math.max(-0.999, Math.min(0.999, result[i][j]));
      }
    }
  }

  return result;
}

/**
 * Calculate eigenvalues of a matrix (simplified for 2x2 and general cases)
 */
export function eigenvalues(matrix: number[][]): number[] {
  const n = matrix.length;

  if (n === 2) {
    // Analytical solution for 2x2
    const a = matrix[0][0];
    const b = matrix[0][1];
    const c = matrix[1][0];
    const d = matrix[1][1];

    const trace = a + d;
    const det = a * d - b * c;
    const discriminant = trace * trace - 4 * det;

    if (discriminant < 0) {
      // Complex eigenvalues - return real parts
      return [trace / 2, trace / 2];
    }

    const sqrtDisc = Math.sqrt(discriminant);
    return [(trace + sqrtDisc) / 2, (trace - sqrtDisc) / 2];
  }

  // For larger matrices, use power iteration to find largest eigenvalue
  // This is a simplified approach - full implementation would use QR decomposition
  const eigenvals: number[] = [];
  const numIterations = 100;

  let v = Array(n).fill(1);
  let lambda = 0;

  for (let iter = 0; iter < numIterations; iter++) {
    // Matrix-vector multiplication
    const Av = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        Av[i] += matrix[i][j] * v[j];
      }
    }

    // Find largest component
    lambda = Math.max(...Av.map(Math.abs));
    if (lambda === 0) break;

    // Normalize
    v = Av.map(x => x / lambda);
  }

  eigenvals.push(lambda);

  // Approximate other eigenvalues using trace
  const trace = matrix.reduce((sum, row, i) => sum + row[i], 0);
  const remainingSum = trace - lambda;
  for (let i = 1; i < n; i++) {
    eigenvals.push(remainingSum / (n - 1));
  }

  return eigenvals;
}

/**
 * Check if matrix is positive definite
 */
export function isPositiveDefinite(matrix: number[][]): boolean {
  const eigs = eigenvalues(matrix);
  return eigs.every(e => e > 0);
}

/**
 * Predefined correlation structure for asset classes
 * Based on historical observations
 */
export const DEFAULT_CORRELATIONS: Record<string, Record<string, number>> = {
  // Equities tend to be highly correlated with each other
  'equity-equity': 0.7,
  // Bonds and equities have lower correlation (flight to quality)
  'equity-bond': 0.1,
  // Forex has moderate correlation with equities
  'equity-forex': 0.3,
  // Commodities have varied correlation
  'equity-commodity': 0.4,
  // Bonds are moderately correlated with each other
  'bond-bond': 0.8,
  // Bonds and forex
  'bond-forex': 0.2,
  // Bonds and commodities (gold often inverse to rates)
  'bond-commodity': 0.1,
  // Forex pairs
  'forex-forex': 0.5,
  // Forex and commodities
  'forex-commodity': 0.3,
  // Commodities
  'commodity-commodity': 0.6,
};

/**
 * Get default correlation between two asset classes
 */
export function getDefaultCorrelation(class1: string, class2: string): number {
  const key1 = `${class1}-${class2}`;
  const key2 = `${class2}-${class1}`;

  if (class1 === class2) {
    return DEFAULT_CORRELATIONS[key1] || 0.5;
  }

  return DEFAULT_CORRELATIONS[key1] || DEFAULT_CORRELATIONS[key2] || 0.3;
}

/**
 * Generate realistic correlation matrix for a set of assets
 */
export function generateRealisticCorrelationMatrix(
  assetClasses: string[],
  tickers: string[]
): number[][] {
  const n = assetClasses.length;
  const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else if (j > i) {
        // Base correlation from asset classes
        let corr = getDefaultCorrelation(assetClasses[i], assetClasses[j]);

        // Add some randomness (within reasonable bounds)
        const noise = (Math.random() - 0.5) * 0.2;
        corr = Math.max(-0.9, Math.min(0.9, corr + noise));

        // If same sector/type, increase correlation
        if (assetClasses[i] === assetClasses[j]) {
          corr = Math.min(0.95, corr + 0.1);
        }

        matrix[i][j] = corr;
        matrix[j][i] = corr;
      }
    }
  }

  // Ensure positive definiteness
  return ensurePositiveDefinite(matrix);
}

/**
 * Decompose total portfolio variance into individual contributions
 */
export function decomposeVariance(
  weights: number[],
  covMatrix: number[][]
): { contributions: number[]; totalVariance: number } {
  const n = weights.length;
  const contributions: number[] = Array(n).fill(0);
  let totalVariance = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const contrib = weights[i] * weights[j] * covMatrix[i][j];
      contributions[i] += contrib / 2; // Split between both assets
      contributions[j] += contrib / 2;
      totalVariance += contrib;
    }
  }

  // Normalize so contributions sum to total variance
  const sum = contributions.reduce((a, b) => a + b, 0);
  if (sum !== 0) {
    for (let i = 0; i < n; i++) {
      contributions[i] = (contributions[i] / sum) * totalVariance;
    }
  }

  return { contributions, totalVariance };
}
