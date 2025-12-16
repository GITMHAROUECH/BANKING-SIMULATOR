/**
 * Simulated Market Data Generator
 * Generates realistic historical price data for demo purposes
 */

import type {
  SimulatedAssetData,
  AssetClass,
  Position,
  AssetReturns,
  PortfolioTemplate,
  StressScenario,
} from './types';
import {
  randomNormal,
  mean,
  standardDeviation,
  annualizeVolatility,
  generateCorrelatedNormals,
} from './utils/statistics';
import { generateRealisticCorrelationMatrix } from './utils/correlation';

/**
 * Predefined asset universe with realistic characteristics
 */
export const ASSET_UNIVERSE: SimulatedAssetData[] = [
  // Equities - Major Indices ETFs
  {
    ticker: 'SPY',
    name: 'S&P 500 ETF',
    assetClass: 'equity',
    currentPrice: 478.50,
    currency: 'USD',
    annualizedReturn: 0.10,
    annualizedVolatility: 0.18,
    correlations: {},
    sector: 'Index',
  },
  {
    ticker: 'QQQ',
    name: 'Nasdaq 100 ETF',
    assetClass: 'equity',
    currentPrice: 405.25,
    currency: 'USD',
    annualizedReturn: 0.14,
    annualizedVolatility: 0.24,
    correlations: {},
    sector: 'Technology',
  },
  {
    ticker: 'EFA',
    name: 'MSCI EAFE ETF',
    assetClass: 'equity',
    currentPrice: 72.30,
    currency: 'USD',
    annualizedReturn: 0.06,
    annualizedVolatility: 0.16,
    correlations: {},
    sector: 'International',
  },
  {
    ticker: 'EEM',
    name: 'Emerging Markets ETF',
    assetClass: 'equity',
    currentPrice: 39.85,
    currency: 'USD',
    annualizedReturn: 0.08,
    annualizedVolatility: 0.22,
    correlations: {},
    sector: 'Emerging Markets',
  },
  {
    ticker: 'VGK',
    name: 'FTSE Europe ETF',
    assetClass: 'equity',
    currentPrice: 62.15,
    currency: 'USD',
    annualizedReturn: 0.05,
    annualizedVolatility: 0.17,
    correlations: {},
    sector: 'Europe',
  },
  // Individual Stocks
  {
    ticker: 'AAPL',
    name: 'Apple Inc.',
    assetClass: 'equity',
    currentPrice: 185.50,
    currency: 'USD',
    annualizedReturn: 0.12,
    annualizedVolatility: 0.28,
    correlations: {},
    sector: 'Technology',
  },
  {
    ticker: 'MSFT',
    name: 'Microsoft Corp.',
    assetClass: 'equity',
    currentPrice: 378.90,
    currency: 'USD',
    annualizedReturn: 0.15,
    annualizedVolatility: 0.26,
    correlations: {},
    sector: 'Technology',
  },
  {
    ticker: 'JPM',
    name: 'JPMorgan Chase',
    assetClass: 'equity',
    currentPrice: 172.45,
    currency: 'USD',
    annualizedReturn: 0.08,
    annualizedVolatility: 0.25,
    correlations: {},
    sector: 'Financials',
  },

  // Bonds
  {
    ticker: 'TLT',
    name: 'iShares 20+ Year Treasury',
    assetClass: 'bond',
    currentPrice: 92.50,
    currency: 'USD',
    annualizedReturn: 0.02,
    annualizedVolatility: 0.15,
    correlations: {},
    metadata: { duration: 17.5, yield: 0.045 },
  },
  {
    ticker: 'IEF',
    name: 'iShares 7-10 Year Treasury',
    assetClass: 'bond',
    currentPrice: 95.75,
    currency: 'USD',
    annualizedReturn: 0.025,
    annualizedVolatility: 0.08,
    correlations: {},
    metadata: { duration: 7.8, yield: 0.042 },
  },
  {
    ticker: 'LQD',
    name: 'iShares Investment Grade',
    assetClass: 'bond',
    currentPrice: 108.20,
    currency: 'USD',
    annualizedReturn: 0.035,
    annualizedVolatility: 0.10,
    correlations: {},
    metadata: { duration: 8.5, yield: 0.052, rating: 'A' },
  },
  {
    ticker: 'HYG',
    name: 'iShares High Yield',
    assetClass: 'bond',
    currentPrice: 75.40,
    currency: 'USD',
    annualizedReturn: 0.055,
    annualizedVolatility: 0.12,
    correlations: {},
    metadata: { duration: 3.8, yield: 0.078, rating: 'BB' },
  },
  {
    ticker: 'BND',
    name: 'Vanguard Total Bond',
    assetClass: 'bond',
    currentPrice: 72.85,
    currency: 'USD',
    annualizedReturn: 0.028,
    annualizedVolatility: 0.06,
    correlations: {},
    metadata: { duration: 6.5, yield: 0.038 },
  },

  // Forex (expressed as USD base)
  {
    ticker: 'EUR/USD',
    name: 'Euro / US Dollar',
    assetClass: 'forex',
    currentPrice: 1.0875,
    currency: 'USD',
    annualizedReturn: 0.00,
    annualizedVolatility: 0.08,
    correlations: {},
    metadata: { baseCurrency: 'EUR', quoteCurrency: 'USD' },
  },
  {
    ticker: 'GBP/USD',
    name: 'British Pound / US Dollar',
    assetClass: 'forex',
    currentPrice: 1.2650,
    currency: 'USD',
    annualizedReturn: -0.01,
    annualizedVolatility: 0.10,
    correlations: {},
    metadata: { baseCurrency: 'GBP', quoteCurrency: 'USD' },
  },
  {
    ticker: 'USD/JPY',
    name: 'US Dollar / Japanese Yen',
    assetClass: 'forex',
    currentPrice: 149.50,
    currency: 'JPY',
    annualizedReturn: 0.03,
    annualizedVolatility: 0.11,
    correlations: {},
    metadata: { baseCurrency: 'USD', quoteCurrency: 'JPY' },
  },
  {
    ticker: 'USD/CHF',
    name: 'US Dollar / Swiss Franc',
    assetClass: 'forex',
    currentPrice: 0.8825,
    currency: 'CHF',
    annualizedReturn: -0.01,
    annualizedVolatility: 0.07,
    correlations: {},
    metadata: { baseCurrency: 'USD', quoteCurrency: 'CHF' },
  },

  // Commodities
  {
    ticker: 'GLD',
    name: 'SPDR Gold Shares',
    assetClass: 'commodity',
    currentPrice: 185.70,
    currency: 'USD',
    annualizedReturn: 0.04,
    annualizedVolatility: 0.15,
    correlations: {},
    metadata: { unit: 'oz' },
  },
  {
    ticker: 'SLV',
    name: 'iShares Silver Trust',
    assetClass: 'commodity',
    currentPrice: 21.45,
    currency: 'USD',
    annualizedReturn: 0.02,
    annualizedVolatility: 0.25,
    correlations: {},
    metadata: { unit: 'oz' },
  },
  {
    ticker: 'USO',
    name: 'United States Oil Fund',
    assetClass: 'commodity',
    currentPrice: 72.30,
    currency: 'USD',
    annualizedReturn: 0.05,
    annualizedVolatility: 0.35,
    correlations: {},
    metadata: { unit: 'barrel' },
  },
  {
    ticker: 'UNG',
    name: 'United States Natural Gas',
    assetClass: 'commodity',
    currentPrice: 5.85,
    currency: 'USD',
    annualizedReturn: -0.10,
    annualizedVolatility: 0.50,
    correlations: {},
    metadata: { unit: 'MMBtu' },
  },
  {
    ticker: 'DBA',
    name: 'Agriculture ETF',
    assetClass: 'commodity',
    currentPrice: 24.15,
    currency: 'USD',
    annualizedReturn: 0.01,
    annualizedVolatility: 0.18,
    correlations: {},
    metadata: { unit: 'basket' },
  },
];

/**
 * Generate simulated historical prices using GBM (Geometric Brownian Motion)
 */
export function generateHistoricalPrices(
  assets: SimulatedAssetData[],
  numDays: number,
  seed?: number
): Map<string, number[]> {
  const n = assets.length;
  const assetClasses = assets.map(a => a.assetClass);
  const tickers = assets.map(a => a.ticker);

  // Generate correlation matrix
  const corrMatrix = generateRealisticCorrelationMatrix(assetClasses, tickers);

  // Daily parameters
  const dailyReturns = assets.map(a => a.annualizedReturn / 252);
  const dailyVols = assets.map(a => a.annualizedVolatility / Math.sqrt(252));

  const priceHistory = new Map<string, number[]>();

  // Initialize with current prices
  const currentPrices = [...assets.map(a => a.currentPrice)];
  assets.forEach((asset, i) => {
    priceHistory.set(asset.ticker, [currentPrices[i]]);
  });

  // Generate correlated returns and build price paths backward
  for (let day = 1; day < numDays; day++) {
    // Generate correlated standard normals
    const correlatedNormals = generateCorrelatedNormals(corrMatrix, 1)[0];

    // Calculate returns and update prices (going backward in time)
    for (let i = 0; i < n; i++) {
      const drift = dailyReturns[i];
      const diffusion = dailyVols[i] * correlatedNormals[i];
      const dailyReturn = drift + diffusion;

      // Going backward: previous price = current price / (1 + return)
      const prevPrice = currentPrices[i] / (1 + dailyReturn);
      currentPrices[i] = prevPrice;

      const history = priceHistory.get(assets[i].ticker)!;
      history.unshift(prevPrice); // Add to beginning
    }
  }

  return priceHistory;
}

/**
 * Calculate returns from price history
 */
export function calculateReturnsFromPrices(
  positions: Position[],
  priceHistory: Map<string, number[]>
): AssetReturns[] {
  return positions.map(position => {
    const prices = priceHistory.get(position.ticker) || [];
    const returns: number[] = [];
    const dates: Date[] = [];

    // Calculate log returns
    for (let i = 1; i < prices.length; i++) {
      if (prices[i - 1] > 0 && prices[i] > 0) {
        returns.push(Math.log(prices[i] / prices[i - 1]));
        dates.push(new Date(Date.now() - (prices.length - i - 1) * 24 * 60 * 60 * 1000));
      }
    }

    const dailyVol = standardDeviation(returns);
    const annualVol = annualizeVolatility(dailyVol);
    const meanRet = mean(returns);

    return {
      assetId: position.id,
      ticker: position.ticker,
      returns,
      dates,
      annualizedVolatility: annualVol,
      meanReturn: meanRet * 252, // Annualized
    };
  });
}

/**
 * Portfolio Templates - Predefined portfolios for quick start
 */
export const PORTFOLIO_TEMPLATES: PortfolioTemplate[] = [
  {
    id: 'conservative',
    name: 'Conservative',
    description: 'Low risk portfolio focused on capital preservation with bond-heavy allocation',
    riskLevel: 'conservative',
    expectedReturn: 0.045,
    expectedVolatility: 0.06,
    positions: [
      { name: 'S&P 500 ETF', ticker: 'SPY', assetClass: 'equity', quantity: 20, currentPrice: 478.50, currency: 'USD' },
      { name: 'MSCI EAFE ETF', ticker: 'EFA', assetClass: 'equity', quantity: 15, currentPrice: 72.30, currency: 'USD' },
      { name: 'iShares 7-10 Year Treasury', ticker: 'IEF', assetClass: 'bond', quantity: 100, currentPrice: 95.75, currency: 'USD' },
      { name: 'Vanguard Total Bond', ticker: 'BND', assetClass: 'bond', quantity: 150, currentPrice: 72.85, currency: 'USD' },
      { name: 'SPDR Gold Shares', ticker: 'GLD', assetClass: 'commodity', quantity: 20, currentPrice: 185.70, currency: 'USD' },
    ],
  },
  {
    id: 'balanced',
    name: 'Balanced',
    description: 'Moderate risk portfolio with diversified allocation across asset classes',
    riskLevel: 'balanced',
    expectedReturn: 0.07,
    expectedVolatility: 0.12,
    positions: [
      { name: 'S&P 500 ETF', ticker: 'SPY', assetClass: 'equity', quantity: 50, currentPrice: 478.50, currency: 'USD' },
      { name: 'Nasdaq 100 ETF', ticker: 'QQQ', assetClass: 'equity', quantity: 25, currentPrice: 405.25, currency: 'USD' },
      { name: 'Emerging Markets ETF', ticker: 'EEM', assetClass: 'equity', quantity: 40, currentPrice: 39.85, currency: 'USD' },
      { name: 'iShares 20+ Year Treasury', ticker: 'TLT', assetClass: 'bond', quantity: 40, currentPrice: 92.50, currency: 'USD' },
      { name: 'iShares Investment Grade', ticker: 'LQD', assetClass: 'bond', quantity: 30, currentPrice: 108.20, currency: 'USD' },
      { name: 'SPDR Gold Shares', ticker: 'GLD', assetClass: 'commodity', quantity: 25, currentPrice: 185.70, currency: 'USD' },
      { name: 'Euro / US Dollar', ticker: 'EUR/USD', assetClass: 'forex', quantity: 5000, currentPrice: 1.0875, currency: 'USD' },
    ],
  },
  {
    id: 'aggressive',
    name: 'Aggressive',
    description: 'High risk portfolio targeting maximum growth with equity-heavy allocation',
    riskLevel: 'aggressive',
    expectedReturn: 0.12,
    expectedVolatility: 0.22,
    positions: [
      { name: 'S&P 500 ETF', ticker: 'SPY', assetClass: 'equity', quantity: 80, currentPrice: 478.50, currency: 'USD' },
      { name: 'Nasdaq 100 ETF', ticker: 'QQQ', assetClass: 'equity', quantity: 60, currentPrice: 405.25, currency: 'USD' },
      { name: 'Emerging Markets ETF', ticker: 'EEM', assetClass: 'equity', quantity: 100, currentPrice: 39.85, currency: 'USD' },
      { name: 'Apple Inc.', ticker: 'AAPL', assetClass: 'equity', quantity: 50, currentPrice: 185.50, currency: 'USD' },
      { name: 'Microsoft Corp.', ticker: 'MSFT', assetClass: 'equity', quantity: 30, currentPrice: 378.90, currency: 'USD' },
      { name: 'United States Oil Fund', ticker: 'USO', assetClass: 'commodity', quantity: 40, currentPrice: 72.30, currency: 'USD' },
      { name: 'iShares Silver Trust', ticker: 'SLV', assetClass: 'commodity', quantity: 100, currentPrice: 21.45, currency: 'USD' },
    ],
  },
  {
    id: 'income',
    name: 'Income Focus',
    description: 'Dividend and yield-focused portfolio for steady income generation',
    riskLevel: 'conservative',
    expectedReturn: 0.05,
    expectedVolatility: 0.08,
    positions: [
      { name: 'S&P 500 ETF', ticker: 'SPY', assetClass: 'equity', quantity: 30, currentPrice: 478.50, currency: 'USD' },
      { name: 'JPMorgan Chase', ticker: 'JPM', assetClass: 'equity', quantity: 40, currentPrice: 172.45, currency: 'USD' },
      { name: 'iShares 20+ Year Treasury', ticker: 'TLT', assetClass: 'bond', quantity: 60, currentPrice: 92.50, currency: 'USD' },
      { name: 'iShares Investment Grade', ticker: 'LQD', assetClass: 'bond', quantity: 80, currentPrice: 108.20, currency: 'USD' },
      { name: 'iShares High Yield', ticker: 'HYG', assetClass: 'bond', quantity: 70, currentPrice: 75.40, currency: 'USD' },
      { name: 'SPDR Gold Shares', ticker: 'GLD', assetClass: 'commodity', quantity: 15, currentPrice: 185.70, currency: 'USD' },
    ],
  },
  {
    id: 'global',
    name: 'Global Diversified',
    description: 'Internationally diversified portfolio with exposure to multiple regions and currencies',
    riskLevel: 'balanced',
    expectedReturn: 0.065,
    expectedVolatility: 0.14,
    positions: [
      { name: 'S&P 500 ETF', ticker: 'SPY', assetClass: 'equity', quantity: 40, currentPrice: 478.50, currency: 'USD' },
      { name: 'MSCI EAFE ETF', ticker: 'EFA', assetClass: 'equity', quantity: 50, currentPrice: 72.30, currency: 'USD' },
      { name: 'FTSE Europe ETF', ticker: 'VGK', assetClass: 'equity', quantity: 45, currentPrice: 62.15, currency: 'USD' },
      { name: 'Emerging Markets ETF', ticker: 'EEM', assetClass: 'equity', quantity: 60, currentPrice: 39.85, currency: 'USD' },
      { name: 'iShares 7-10 Year Treasury', ticker: 'IEF', assetClass: 'bond', quantity: 50, currentPrice: 95.75, currency: 'USD' },
      { name: 'Euro / US Dollar', ticker: 'EUR/USD', assetClass: 'forex', quantity: 8000, currentPrice: 1.0875, currency: 'USD' },
      { name: 'British Pound / US Dollar', ticker: 'GBP/USD', assetClass: 'forex', quantity: 5000, currentPrice: 1.2650, currency: 'USD' },
      { name: 'SPDR Gold Shares', ticker: 'GLD', assetClass: 'commodity', quantity: 20, currentPrice: 185.70, currency: 'USD' },
    ],
  },
];

/**
 * Predefined Stress Scenarios
 */
export const STRESS_SCENARIOS: StressScenario[] = [
  {
    id: 'market-crash',
    name: 'Market Crash (2008-style)',
    description: 'Severe equity market decline similar to the 2008 financial crisis',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.40 },
      { assetClass: 'bond', shockPercent: 0.05 },
      { assetClass: 'commodity', shockPercent: -0.25 },
      { assetClass: 'forex', shockPercent: -0.10 },
    ],
  },
  {
    id: 'covid-crash',
    name: 'COVID-19 Crash (2020)',
    description: 'Rapid market decline followed by quick recovery',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.35 },
      { assetClass: 'bond', shockPercent: 0.08 },
      { assetClass: 'commodity', shockPercent: -0.50 },
      { assetClass: 'forex', shockPercent: -0.05 },
    ],
  },
  {
    id: 'rate-hike',
    name: 'Interest Rate Shock (+200bps)',
    description: 'Sudden increase in interest rates affecting bond prices',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.15 },
      { assetClass: 'bond', shockPercent: -0.20 },
      { assetClass: 'commodity', shockPercent: -0.10 },
      { assetClass: 'forex', shockPercent: 0.05 },
    ],
  },
  {
    id: 'inflation-surge',
    name: 'Inflation Surge',
    description: 'High inflation environment affecting all asset classes',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.20 },
      { assetClass: 'bond', shockPercent: -0.15 },
      { assetClass: 'commodity', shockPercent: 0.25 },
      { assetClass: 'forex', shockPercent: -0.08 },
    ],
  },
  {
    id: 'tech-selloff',
    name: 'Tech Sector Selloff',
    description: 'Technology sector correction affecting growth stocks',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.25 },
      { assetClass: 'bond', shockPercent: 0.02 },
      { assetClass: 'commodity', shockPercent: -0.05 },
      { assetClass: 'forex', shockPercent: -0.02 },
    ],
  },
  {
    id: 'oil-crisis',
    name: 'Oil Price Shock (+50%)',
    description: 'Major oil price spike affecting energy and transportation',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.12 },
      { assetClass: 'bond', shockPercent: -0.05 },
      { assetClass: 'commodity', shockPercent: 0.30 },
      { assetClass: 'forex', shockPercent: -0.03 },
    ],
  },
  {
    id: 'emerging-crisis',
    name: 'Emerging Markets Crisis',
    description: 'Currency and debt crisis in emerging markets',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.18 },
      { assetClass: 'bond', shockPercent: 0.03 },
      { assetClass: 'commodity', shockPercent: -0.15 },
      { assetClass: 'forex', shockPercent: -0.12 },
    ],
  },
  {
    id: 'black-swan',
    name: 'Black Swan Event',
    description: 'Extreme tail event with unprecedented market moves',
    shocks: [
      { assetClass: 'equity', shockPercent: -0.50 },
      { assetClass: 'bond', shockPercent: -0.10 },
      { assetClass: 'commodity', shockPercent: -0.35 },
      { assetClass: 'forex', shockPercent: -0.20 },
    ],
  },
];

/**
 * Get asset data by ticker
 */
export function getAssetByTicker(ticker: string): SimulatedAssetData | undefined {
  return ASSET_UNIVERSE.find(a => a.ticker === ticker);
}

/**
 * Get assets by class
 */
export function getAssetsByClass(assetClass: AssetClass): SimulatedAssetData[] {
  return ASSET_UNIVERSE.filter(a => a.assetClass === assetClass);
}

/**
 * Create position from template position
 */
export function createPositionFromTemplate(
  templatePosition: Omit<Position, 'id'>
): Position {
  return {
    ...templatePosition,
    id: `${templatePosition.ticker}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  };
}

/**
 * Apply stress scenario to positions
 */
export function applyStressScenario(
  positions: Position[],
  scenario: StressScenario
): { position: Position; loss: number; lossPercent: number }[] {
  return positions.map(position => {
    const assetShock = scenario.shocks.find(s => {
      if (s.ticker) return s.ticker === position.ticker;
      return s.assetClass === position.assetClass;
    });

    const shockPercent = assetShock?.shockPercent || 0;
    const positionValue = position.quantity * position.currentPrice;
    const loss = positionValue * shockPercent;

    return {
      position,
      loss: Math.abs(loss),
      lossPercent: shockPercent,
    };
  });
}
