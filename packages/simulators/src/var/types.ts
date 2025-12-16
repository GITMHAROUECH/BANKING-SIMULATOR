/**
 * VaR/Expected Shortfall Simulator Types
 * Professional-grade type definitions for market risk calculations
 */

// Asset Classes
export type AssetClass = 'equity' | 'bond' | 'forex' | 'commodity';

// VaR Calculation Methods
export type VaRMethod = 'historical' | 'variance-covariance' | 'monte-carlo';

// Confidence Levels (Basel III compliant)
export type ConfidenceLevel = 0.90 | 0.95 | 0.99 | 0.995;

// Time Horizons
export type TimeHorizon = 1 | 10 | 21 | 252; // Days: 1 day, 10 days (Basel), 1 month, 1 year

// Historical Period (in years)
export type HistoricalPeriod = 1 | 2 | 5;

// Portfolio Position
export interface Position {
  id: string;
  name: string;
  ticker: string;
  assetClass: AssetClass;
  quantity: number;
  currentPrice: number;
  currency: string;
  // Additional fields per asset class
  metadata?: PositionMetadata;
}

export interface PositionMetadata {
  // Equity
  sector?: string;
  exchange?: string;
  // Bond
  duration?: number;
  yield?: number;
  maturity?: string;
  rating?: string;
  // Forex
  baseCurrency?: string;
  quoteCurrency?: string;
  // Commodity
  unit?: string;
  deliveryMonth?: string;
}

// Portfolio
export interface Portfolio {
  id: string;
  name: string;
  positions: Position[];
  baseCurrency: string;
  createdAt: Date;
  updatedAt: Date;
}

// Historical Price Data
export interface PriceData {
  date: Date;
  price: number;
}

export interface AssetReturns {
  assetId: string;
  ticker: string;
  returns: number[];
  dates: Date[];
  annualizedVolatility: number;
  meanReturn: number;
}

// VaR Calculation Parameters
export interface VaRParameters {
  method: VaRMethod;
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  historicalPeriod: HistoricalPeriod;
  // Monte Carlo specific
  numSimulations?: number;
  // Stress testing
  stressScenarios?: StressScenario[];
}

// Stress Scenario
export interface StressScenario {
  id: string;
  name: string;
  description: string;
  shocks: AssetShock[];
}

export interface AssetShock {
  assetClass: AssetClass;
  ticker?: string;
  shockPercent: number; // e.g., -0.20 for -20%
}

// VaR Results
export interface VaRResult {
  // Core metrics
  var: number;
  varPercent: number;
  expectedShortfall: number;
  expectedShortfallPercent: number;

  // Portfolio info
  portfolioValue: number;

  // Risk decomposition
  componentVaR: ComponentVaR[];
  marginalVaR: MarginalVaR[];
  incrementalVaR: IncrementalVaR[];

  // Diversification
  undiversifiedVaR: number;
  diversificationBenefit: number;
  diversificationBenefitPercent: number;

  // Distribution data for charts
  distribution: DistributionData;

  // Correlation matrix
  correlationMatrix: CorrelationMatrix;

  // Rolling VaR (for time series chart)
  rollingVaR?: RollingVaRPoint[];

  // Stress test results
  stressTestResults?: StressTestResult[];

  // Metadata
  method: VaRMethod;
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  calculationTime: number; // milliseconds
  calculatedAt: Date;
}

// Component VaR - contribution of each asset to total VaR
export interface ComponentVaR {
  assetId: string;
  ticker: string;
  name: string;
  componentVaR: number;
  percentContribution: number;
  weight: number;
}

// Marginal VaR - sensitivity of VaR to small changes in position
export interface MarginalVaR {
  assetId: string;
  ticker: string;
  name: string;
  marginalVaR: number;
  marginalVaRPercent: number;
}

// Incremental VaR - impact of adding/removing entire position
export interface IncrementalVaR {
  assetId: string;
  ticker: string;
  name: string;
  incrementalVaR: number;
  incrementalVaRPercent: number;
}

// Distribution data for P&L histogram
export interface DistributionData {
  bins: DistributionBin[];
  mean: number;
  stdDev: number;
  skewness: number;
  kurtosis: number;
  varCutoff: number;
  esCutoff: number;
}

export interface DistributionBin {
  start: number;
  end: number;
  count: number;
  frequency: number;
  isBeyondVaR: boolean;
}

// Correlation Matrix
export interface CorrelationMatrix {
  assets: string[];
  tickers: string[];
  matrix: number[][];
}

// Rolling VaR for time series
export interface RollingVaRPoint {
  date: Date;
  var: number;
  varPercent: number;
  portfolioValue: number;
}

// Stress Test Result
export interface StressTestResult {
  scenarioId: string;
  scenarioName: string;
  portfolioLoss: number;
  portfolioLossPercent: number;
  positionLosses: PositionLoss[];
}

export interface PositionLoss {
  assetId: string;
  ticker: string;
  loss: number;
  lossPercent: number;
}

// Portfolio Templates
export interface PortfolioTemplate {
  id: string;
  name: string;
  description: string;
  riskLevel: 'conservative' | 'balanced' | 'aggressive';
  positions: Omit<Position, 'id'>[];
  expectedReturn: number;
  expectedVolatility: number;
}

// Simulated Asset Data (for demo purposes)
export interface SimulatedAssetData {
  ticker: string;
  name: string;
  assetClass: AssetClass;
  currentPrice: number;
  currency: string;
  annualizedReturn: number;
  annualizedVolatility: number;
  correlations: Record<string, number>;
  sector?: string;
  metadata?: PositionMetadata;
}

// Monte Carlo Simulation Path
export interface SimulationPath {
  portfolioReturns: number[];
  assetReturns: number[][];
}

// Calculation Progress (for UI feedback)
export interface CalculationProgress {
  stage: 'preparing' | 'calculating' | 'analyzing' | 'complete';
  progress: number; // 0-100
  message: string;
}

// Error types
export interface VaRCalculationError {
  code: string;
  message: string;
  details?: string;
}

// Export configurations
export interface ExportConfig {
  format: 'pdf' | 'csv' | 'json';
  includeCharts: boolean;
  includeMethodology: boolean;
  includeDisclaimer: boolean;
}
