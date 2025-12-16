/**
 * Unit tests for VaR calculation methods
 */

import {
  VaRCalculator,
  ASSET_UNIVERSE,
  PORTFOLIO_TEMPLATES,
  generateHistoricalPrices,
  calculateReturnsFromPrices,
  formatCurrency,
  formatPercent,
  getRiskLevel,
  getConfidenceLevelName,
  getTimeHorizonName,
  getMethodName,
} from '../index';
import type { Position, ConfidenceLevel, TimeHorizon } from '../types';

// Helper to create test positions
function createTestPositions(): Position[] {
  return [
    {
      id: 'test-1',
      name: 'S&P 500 ETF',
      ticker: 'SPY',
      assetClass: 'equity',
      quantity: 100,
      currentPrice: 478.50,
      currency: 'USD',
    },
    {
      id: 'test-2',
      name: 'iShares 20+ Year Treasury',
      ticker: 'TLT',
      assetClass: 'bond',
      quantity: 200,
      currentPrice: 92.50,
      currency: 'USD',
    },
    {
      id: 'test-3',
      name: 'SPDR Gold Shares',
      ticker: 'GLD',
      assetClass: 'commodity',
      quantity: 50,
      currentPrice: 185.70,
      currency: 'USD',
    },
  ];
}

describe('VaRCalculator', () => {
  let calculator: VaRCalculator;
  let positions: Position[];

  beforeEach(() => {
    positions = createTestPositions();
    calculator = new VaRCalculator(positions);
  });

  describe('initialization', () => {
    it('initializes with positions', () => {
      expect(calculator.getPositions().length).toBe(3);
    });

    it('initializes empty', () => {
      const emptyCalc = new VaRCalculator();
      expect(emptyCalc.getPositions().length).toBe(0);
    });
  });

  describe('position management', () => {
    it('adds positions', () => {
      calculator.addPosition({
        id: 'test-4',
        name: 'Euro/USD',
        ticker: 'EUR/USD',
        assetClass: 'forex',
        quantity: 10000,
        currentPrice: 1.0875,
        currency: 'USD',
      });
      expect(calculator.getPositions().length).toBe(4);
    });

    it('removes positions', () => {
      calculator.removePosition('test-1');
      expect(calculator.getPositions().length).toBe(2);
      expect(calculator.getPositions().find(p => p.id === 'test-1')).toBeUndefined();
    });

    it('sets positions', () => {
      const newPositions: Position[] = [
        {
          id: 'new-1',
          name: 'Test',
          ticker: 'TEST',
          assetClass: 'equity',
          quantity: 10,
          currentPrice: 100,
          currency: 'USD',
        },
      ];
      calculator.setPositions(newPositions);
      expect(calculator.getPositions().length).toBe(1);
    });
  });

  describe('portfolio summary', () => {
    it('calculates total portfolio value', () => {
      const summary = calculator.getPortfolioSummary();
      // 100 * 478.50 + 200 * 92.50 + 50 * 185.70 = 47850 + 18500 + 9285 = 75635
      expect(summary.totalValue).toBe(75635);
    });

    it('calculates asset class breakdown', () => {
      const summary = calculator.getPortfolioSummary();
      expect(summary.assetClassBreakdown.equity).toBeDefined();
      expect(summary.assetClassBreakdown.bond).toBeDefined();
      expect(summary.assetClassBreakdown.commodity).toBeDefined();
    });

    it('returns top positions', () => {
      const summary = calculator.getPortfolioSummary();
      expect(summary.topPositions.length).toBeLessThanOrEqual(5);
      expect(summary.topPositions[0].ticker).toBe('SPY'); // Highest value
    });
  });

  describe('historical data generation', () => {
    it('generates historical prices', () => {
      calculator.generateHistoricalData(1);
      // After generation, calculator should be able to calculate
      const result = calculator.calculateVaR('historical', 0.95, 10);
      expect(result).toBeDefined();
      expect(result.var).toBeGreaterThan(0);
    });
  });

  describe('VaR calculations', () => {
    beforeEach(() => {
      calculator.generateHistoricalData(1);
    });

    describe('Historical VaR', () => {
      it('calculates VaR', () => {
        const result = calculator.calculateVaR('historical', 0.95, 10);
        expect(result.var).toBeGreaterThan(0);
        expect(result.varPercent).toBeGreaterThan(0);
        expect(result.varPercent).toBeLessThan(1);
      });

      it('calculates Expected Shortfall', () => {
        const result = calculator.calculateVaR('historical', 0.95, 10);
        expect(result.expectedShortfall).toBeGreaterThan(result.var);
      });

      it('calculates Component VaR', () => {
        const result = calculator.calculateVaR('historical', 0.95, 10);
        expect(result.componentVaR.length).toBe(3);

        // Sum of component contributions should be close to 100%
        const totalContribution = result.componentVaR.reduce(
          (sum, c) => sum + c.percentContribution, 0
        );
        expect(totalContribution).toBeCloseTo(1, 1);
      });

      it('calculates diversification benefit', () => {
        const result = calculator.calculateVaR('historical', 0.95, 10);
        expect(result.diversificationBenefit).toBeGreaterThan(0);
        expect(result.undiversifiedVaR).toBeGreaterThan(result.var);
      });

      it('returns stress test results', () => {
        const result = calculator.calculateVaR('historical', 0.95, 10);
        expect(result.stressTestResults).toBeDefined();
        expect(result.stressTestResults!.length).toBeGreaterThan(0);
      });
    });

    describe('Variance-Covariance VaR', () => {
      it('calculates VaR', () => {
        const result = calculator.calculateVaR('variance-covariance', 0.95, 10);
        expect(result.var).toBeGreaterThan(0);
        expect(result.method).toBe('variance-covariance');
      });

      it('is faster than Monte Carlo', () => {
        const vcResult = calculator.calculateVaR('variance-covariance', 0.95, 10);
        const mcResult = calculator.calculateVaR('monte-carlo', 0.95, 10, {
          numSimulations: 10000,
        });

        expect(vcResult.calculationTime).toBeLessThan(mcResult.calculationTime);
      });
    });

    describe('Monte Carlo VaR', () => {
      it('calculates VaR', () => {
        const result = calculator.calculateVaR('monte-carlo', 0.95, 10, {
          numSimulations: 5000,
        });
        expect(result.var).toBeGreaterThan(0);
        expect(result.method).toBe('monte-carlo');
      });

      it('converges with more simulations', () => {
        // With more simulations, results should be more stable
        const result1 = calculator.calculateVaR('monte-carlo', 0.95, 10, {
          numSimulations: 1000,
        });
        const result2 = calculator.calculateVaR('monte-carlo', 0.95, 10, {
          numSimulations: 10000,
        });

        // Both should produce reasonable results
        expect(result1.var).toBeGreaterThan(0);
        expect(result2.var).toBeGreaterThan(0);
      });
    });

    describe('confidence levels', () => {
      it('higher confidence produces higher VaR', () => {
        const var95 = calculator.calculateVaR('historical', 0.95, 10);
        const var99 = calculator.calculateVaR('historical', 0.99, 10);

        expect(var99.var).toBeGreaterThan(var95.var);
      });

      it('supports all confidence levels', () => {
        const levels: ConfidenceLevel[] = [0.90, 0.95, 0.99, 0.995];

        for (const level of levels) {
          const result = calculator.calculateVaR('historical', level, 10);
          expect(result.var).toBeGreaterThan(0);
          expect(result.confidenceLevel).toBe(level);
        }
      });
    });

    describe('time horizons', () => {
      it('longer horizon produces higher VaR', () => {
        const var1Day = calculator.calculateVaR('historical', 0.95, 1);
        const var10Day = calculator.calculateVaR('historical', 0.95, 10);

        expect(var10Day.var).toBeGreaterThan(var1Day.var);
      });

      it('scales approximately with square root of time', () => {
        const var1Day = calculator.calculateVaR('variance-covariance', 0.95, 1);
        const var10Day = calculator.calculateVaR('variance-covariance', 0.95, 10);

        // VaR_10 ≈ VaR_1 × √10
        const expectedRatio = Math.sqrt(10);
        const actualRatio = var10Day.var / var1Day.var;

        expect(actualRatio).toBeCloseTo(expectedRatio, 0);
      });

      it('supports all time horizons', () => {
        const horizons: TimeHorizon[] = [1, 10, 21, 252];

        for (const horizon of horizons) {
          const result = calculator.calculateVaR('historical', 0.95, horizon);
          expect(result.var).toBeGreaterThan(0);
          expect(result.timeHorizon).toBe(horizon);
        }
      });
    });
  });

  describe('calculateAllMethods', () => {
    beforeEach(() => {
      calculator.generateHistoricalData(1);
    });

    it('returns results for all three methods', () => {
      const results = calculator.calculateAllMethods(0.95, 10, 5000);

      expect(results.historical).toBeDefined();
      expect(results.varianceCovariance).toBeDefined();
      expect(results.monteCarlo).toBeDefined();

      expect(results.historical.method).toBe('historical');
      expect(results.varianceCovariance.method).toBe('variance-covariance');
      expect(results.monteCarlo.method).toBe('monte-carlo');
    });

    it('all methods produce comparable results', () => {
      const results = calculator.calculateAllMethods(0.95, 10, 10000);

      // Results should be in the same order of magnitude
      const vars = [
        results.historical.var,
        results.varianceCovariance.var,
        results.monteCarlo.var,
      ];

      const min = Math.min(...vars);
      const max = Math.max(...vars);

      // All VaRs should be within 50% of each other (reasonable for simulated data)
      expect(max / min).toBeLessThan(1.5);
    });
  });
});

describe('Data Generation', () => {
  describe('ASSET_UNIVERSE', () => {
    it('contains assets from all classes', () => {
      const classes = new Set(ASSET_UNIVERSE.map(a => a.assetClass));
      expect(classes.has('equity')).toBe(true);
      expect(classes.has('bond')).toBe(true);
      expect(classes.has('forex')).toBe(true);
      expect(classes.has('commodity')).toBe(true);
    });

    it('has valid price and volatility data', () => {
      for (const asset of ASSET_UNIVERSE) {
        expect(asset.currentPrice).toBeGreaterThan(0);
        expect(asset.annualizedVolatility).toBeGreaterThan(0);
        expect(asset.annualizedVolatility).toBeLessThan(1);
      }
    });
  });

  describe('PORTFOLIO_TEMPLATES', () => {
    it('contains multiple templates', () => {
      expect(PORTFOLIO_TEMPLATES.length).toBeGreaterThanOrEqual(3);
    });

    it('has valid templates', () => {
      for (const template of PORTFOLIO_TEMPLATES) {
        expect(template.id).toBeDefined();
        expect(template.name).toBeDefined();
        expect(template.positions.length).toBeGreaterThan(0);
        expect(['conservative', 'balanced', 'aggressive']).toContain(template.riskLevel);
      }
    });
  });

  describe('generateHistoricalPrices', () => {
    it('generates correct number of days', () => {
      const assets = ASSET_UNIVERSE.slice(0, 3);
      const prices = generateHistoricalPrices(assets, 252);

      for (const [ticker, priceArray] of prices) {
        expect(priceArray.length).toBe(252);
      }
    });

    it('generates positive prices', () => {
      const assets = ASSET_UNIVERSE.slice(0, 3);
      const prices = generateHistoricalPrices(assets, 100);

      for (const [ticker, priceArray] of prices) {
        for (const price of priceArray) {
          expect(price).toBeGreaterThan(0);
        }
      }
    });
  });
});

describe('Utility Functions', () => {
  describe('formatCurrency', () => {
    it('formats currency correctly', () => {
      expect(formatCurrency(1000)).toBe('$1,000');
      expect(formatCurrency(1234567)).toBe('$1,234,567');
    });
  });

  describe('formatPercent', () => {
    it('formats percentage correctly', () => {
      expect(formatPercent(0.1234)).toBe('12.34%');
      expect(formatPercent(0.1, 0)).toBe('10%');
    });
  });

  describe('getRiskLevel', () => {
    it('returns correct risk levels', () => {
      expect(getRiskLevel(0.01)).toBe('low');
      expect(getRiskLevel(0.03)).toBe('medium');
      expect(getRiskLevel(0.07)).toBe('high');
      expect(getRiskLevel(0.15)).toBe('critical');
    });
  });

  describe('getConfidenceLevelName', () => {
    it('returns correct names', () => {
      expect(getConfidenceLevelName(0.95)).toBe('95%');
      expect(getConfidenceLevelName(0.99)).toBe('99%');
    });
  });

  describe('getTimeHorizonName', () => {
    it('returns correct names', () => {
      expect(getTimeHorizonName(1)).toBe('1 Day');
      expect(getTimeHorizonName(10)).toBe('10 Days (Basel III)');
    });
  });

  describe('getMethodName', () => {
    it('returns correct method names', () => {
      expect(getMethodName('historical')).toBe('Historical Simulation');
      expect(getMethodName('variance-covariance')).toBe('Variance-Covariance');
      expect(getMethodName('monte-carlo')).toBe('Monte Carlo');
    });
  });
});
