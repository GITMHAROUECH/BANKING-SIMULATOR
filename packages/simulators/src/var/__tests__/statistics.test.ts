/**
 * Unit tests for statistical utility functions
 */

import {
  mean,
  variance,
  standardDeviation,
  covariance,
  correlation,
  percentile,
  skewness,
  kurtosis,
  normalQuantile,
  normalCDF,
  normalPDF,
  logReturns,
  simpleReturns,
  annualizeVolatility,
  scaleVaR,
  portfolioVariance,
  sum,
  weightedMean,
  choleskyDecomposition,
} from '../utils/statistics';

describe('Basic Statistics', () => {
  describe('mean', () => {
    it('calculates mean correctly', () => {
      expect(mean([1, 2, 3, 4, 5])).toBe(3);
      expect(mean([10, 20, 30])).toBe(20);
      expect(mean([0])).toBe(0);
    });

    it('returns 0 for empty array', () => {
      expect(mean([])).toBe(0);
    });

    it('handles negative numbers', () => {
      expect(mean([-5, -3, -1, 1, 3, 5])).toBe(0);
    });
  });

  describe('variance', () => {
    it('calculates sample variance correctly', () => {
      const values = [2, 4, 4, 4, 5, 5, 7, 9];
      const result = variance(values, true);
      expect(result).toBeCloseTo(4.571, 2);
    });

    it('calculates population variance correctly', () => {
      const values = [2, 4, 4, 4, 5, 5, 7, 9];
      const result = variance(values, false);
      expect(result).toBeCloseTo(4, 2);
    });

    it('returns 0 for single value', () => {
      expect(variance([5])).toBe(0);
    });

    it('returns 0 for empty array', () => {
      expect(variance([])).toBe(0);
    });
  });

  describe('standardDeviation', () => {
    it('calculates standard deviation correctly', () => {
      const values = [2, 4, 4, 4, 5, 5, 7, 9];
      const result = standardDeviation(values, true);
      expect(result).toBeCloseTo(2.138, 2);
    });

    it('is consistent with variance', () => {
      const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const v = variance(values);
      const sd = standardDeviation(values);
      expect(Math.pow(sd, 2)).toBeCloseTo(v, 10);
    });
  });

  describe('covariance', () => {
    it('calculates covariance correctly', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [2, 4, 6, 8, 10];
      const result = covariance(x, y);
      expect(result).toBeCloseTo(5, 2);
    });

    it('throws for unequal length arrays', () => {
      expect(() => covariance([1, 2], [1, 2, 3])).toThrow();
    });

    it('returns 0 for empty arrays', () => {
      expect(covariance([], [])).toBe(0);
    });

    it('is symmetric', () => {
      const x = [1, 3, 5, 7, 9];
      const y = [2, 4, 6, 8, 10];
      expect(covariance(x, y)).toBeCloseTo(covariance(y, x), 10);
    });
  });

  describe('correlation', () => {
    it('returns 1 for perfectly correlated data', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [2, 4, 6, 8, 10];
      expect(correlation(x, y)).toBeCloseTo(1, 5);
    });

    it('returns -1 for perfectly negatively correlated data', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [5, 4, 3, 2, 1];
      expect(correlation(x, y)).toBeCloseTo(-1, 5);
    });

    it('returns 0 for uncorrelated data', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [5, 5, 5, 5, 5]; // constant
      expect(correlation(x, y)).toBe(0);
    });

    it('is bounded between -1 and 1', () => {
      const x = [1, 5, 2, 8, 3, 9, 4, 7];
      const y = [2, 6, 3, 9, 1, 7, 5, 8];
      const result = correlation(x, y);
      expect(result).toBeGreaterThanOrEqual(-1);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  describe('percentile', () => {
    it('calculates percentiles correctly', () => {
      const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      expect(percentile(values, 50)).toBe(5.5);
      expect(percentile(values, 0)).toBe(1);
      expect(percentile(values, 100)).toBe(10);
    });

    it('handles unsorted input', () => {
      const values = [10, 5, 3, 8, 1, 7, 2, 9, 4, 6];
      expect(percentile(values, 50)).toBe(5.5);
    });

    it('throws for invalid percentile', () => {
      expect(() => percentile([1, 2, 3], -1)).toThrow();
      expect(() => percentile([1, 2, 3], 101)).toThrow();
    });

    it('returns 0 for empty array', () => {
      expect(percentile([], 50)).toBe(0);
    });
  });

  describe('skewness', () => {
    it('returns approximately 0 for symmetric distribution', () => {
      const values = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      expect(Math.abs(skewness(values))).toBeLessThan(0.1);
    });

    it('returns positive for right-skewed distribution', () => {
      const values = [1, 1, 1, 2, 2, 3, 10];
      expect(skewness(values)).toBeGreaterThan(0);
    });

    it('returns 0 for insufficient data', () => {
      expect(skewness([1, 2])).toBe(0);
    });
  });

  describe('kurtosis', () => {
    it('returns approximately 0 for normal-like distribution', () => {
      // A roughly normal sample
      const values = [-2.1, -1.5, -0.8, -0.3, 0.1, 0.4, 0.9, 1.4, 2.0];
      const k = kurtosis(values);
      expect(Math.abs(k)).toBeLessThan(2);
    });

    it('returns 0 for insufficient data', () => {
      expect(kurtosis([1, 2, 3])).toBe(0);
    });
  });
});

describe('Normal Distribution Functions', () => {
  describe('normalQuantile', () => {
    it('calculates quantiles correctly', () => {
      expect(normalQuantile(0.5)).toBeCloseTo(0, 2);
      expect(normalQuantile(0.95)).toBeCloseTo(1.645, 2);
      expect(normalQuantile(0.99)).toBeCloseTo(2.326, 2);
      expect(normalQuantile(0.025)).toBeCloseTo(-1.96, 2);
    });

    it('throws for invalid probability', () => {
      expect(() => normalQuantile(0)).toThrow();
      expect(() => normalQuantile(1)).toThrow();
      expect(() => normalQuantile(-0.1)).toThrow();
      expect(() => normalQuantile(1.1)).toThrow();
    });
  });

  describe('normalCDF', () => {
    it('calculates CDF correctly', () => {
      expect(normalCDF(0)).toBeCloseTo(0.5, 2);
      expect(normalCDF(1.96)).toBeCloseTo(0.975, 2);
      expect(normalCDF(-1.96)).toBeCloseTo(0.025, 2);
    });

    it('is bounded between 0 and 1', () => {
      expect(normalCDF(-10)).toBeGreaterThan(0);
      expect(normalCDF(10)).toBeLessThan(1);
    });
  });

  describe('normalPDF', () => {
    it('has maximum at 0', () => {
      expect(normalPDF(0)).toBeGreaterThan(normalPDF(1));
      expect(normalPDF(0)).toBeGreaterThan(normalPDF(-1));
    });

    it('is symmetric', () => {
      expect(normalPDF(1)).toBeCloseTo(normalPDF(-1), 10);
      expect(normalPDF(2)).toBeCloseTo(normalPDF(-2), 10);
    });

    it('calculates PDF correctly at 0', () => {
      expect(normalPDF(0)).toBeCloseTo(0.3989, 3);
    });
  });
});

describe('Return Calculations', () => {
  describe('logReturns', () => {
    it('calculates log returns correctly', () => {
      const prices = [100, 105, 102, 110];
      const returns = logReturns(prices);
      expect(returns.length).toBe(3);
      expect(returns[0]).toBeCloseTo(Math.log(105 / 100), 10);
      expect(returns[1]).toBeCloseTo(Math.log(102 / 105), 10);
      expect(returns[2]).toBeCloseTo(Math.log(110 / 102), 10);
    });

    it('returns empty array for insufficient data', () => {
      expect(logReturns([100])).toEqual([]);
      expect(logReturns([])).toEqual([]);
    });
  });

  describe('simpleReturns', () => {
    it('calculates simple returns correctly', () => {
      const prices = [100, 110, 99, 121];
      const returns = simpleReturns(prices);
      expect(returns.length).toBe(3);
      expect(returns[0]).toBeCloseTo(0.1, 10);
      expect(returns[1]).toBeCloseTo(-0.1, 10);
      expect(returns[2]).toBeCloseTo(0.2222, 3);
    });
  });

  describe('annualizeVolatility', () => {
    it('scales daily volatility to annual', () => {
      const dailyVol = 0.01; // 1% daily
      const annualVol = annualizeVolatility(dailyVol);
      expect(annualVol).toBeCloseTo(dailyVol * Math.sqrt(252), 5);
    });

    it('accepts custom trading days', () => {
      const dailyVol = 0.01;
      const annualVol = annualizeVolatility(dailyVol, 260);
      expect(annualVol).toBeCloseTo(dailyVol * Math.sqrt(260), 5);
    });
  });

  describe('scaleVaR', () => {
    it('scales VaR using square root of time', () => {
      const var1Day = 1000;
      expect(scaleVaR(var1Day, 1)).toBe(1000);
      expect(scaleVaR(var1Day, 10)).toBeCloseTo(1000 * Math.sqrt(10), 5);
      expect(scaleVaR(var1Day, 252)).toBeCloseTo(1000 * Math.sqrt(252), 5);
    });
  });
});

describe('Portfolio Calculations', () => {
  describe('portfolioVariance', () => {
    it('calculates portfolio variance correctly', () => {
      const weights = [0.6, 0.4];
      const covMatrix = [
        [0.04, 0.006],
        [0.006, 0.09],
      ];
      const result = portfolioVariance(weights, covMatrix);
      // 0.6^2 * 0.04 + 0.4^2 * 0.09 + 2 * 0.6 * 0.4 * 0.006
      expect(result).toBeCloseTo(0.0317, 3);
    });

    it('handles single asset', () => {
      const weights = [1.0];
      const covMatrix = [[0.04]];
      expect(portfolioVariance(weights, covMatrix)).toBe(0.04);
    });
  });

  describe('sum', () => {
    it('sums array correctly', () => {
      expect(sum([1, 2, 3, 4, 5])).toBe(15);
      expect(sum([-5, 5])).toBe(0);
      expect(sum([])).toBe(0);
    });
  });

  describe('weightedMean', () => {
    it('calculates weighted mean correctly', () => {
      const values = [10, 20, 30];
      const weights = [1, 2, 1];
      expect(weightedMean(values, weights)).toBe(20);
    });

    it('throws for unequal lengths', () => {
      expect(() => weightedMean([1, 2], [1])).toThrow();
    });
  });
});

describe('Matrix Operations', () => {
  describe('choleskyDecomposition', () => {
    it('decomposes identity matrix', () => {
      const I = [
        [1, 0],
        [0, 1],
      ];
      const L = choleskyDecomposition(I);
      expect(L[0][0]).toBeCloseTo(1, 5);
      expect(L[1][1]).toBeCloseTo(1, 5);
      expect(L[0][1]).toBeCloseTo(0, 5);
      expect(L[1][0]).toBeCloseTo(0, 5);
    });

    it('decomposes correlation matrix', () => {
      const corr = [
        [1, 0.5],
        [0.5, 1],
      ];
      const L = choleskyDecomposition(corr);

      // L * L^T should equal original matrix
      const reconstructed = [
        [L[0][0] * L[0][0], L[0][0] * L[1][0]],
        [L[1][0] * L[0][0], L[1][0] * L[1][0] + L[1][1] * L[1][1]],
      ];

      expect(reconstructed[0][0]).toBeCloseTo(corr[0][0], 5);
      expect(reconstructed[0][1]).toBeCloseTo(corr[0][1], 5);
      expect(reconstructed[1][0]).toBeCloseTo(corr[1][0], 5);
      expect(reconstructed[1][1]).toBeCloseTo(corr[1][1], 5);
    });
  });
});
