# VaR / Expected Shortfall Simulator

Professional-grade Value at Risk (VaR) and Expected Shortfall (ES) calculator for market risk analysis.

## Overview

This package provides a comprehensive suite of tools for calculating and analyzing market risk using industry-standard methodologies. It's designed to be comparable to professional tools like Bloomberg PORT, RiskMetrics, and Moody's Analytics.

## Features

### Three Calculation Methods

| Method | Description | Best For |
|--------|-------------|----------|
| **Historical** | Non-parametric approach using actual historical returns | Abundant data, no distribution assumptions |
| **Variance-Covariance** | Parametric approach assuming normal distribution | Quick calculations, linear portfolios |
| **Monte Carlo** | Simulation-based approach with random sampling | Complex portfolios, non-linear instruments |

### Risk Metrics

- **Value at Risk (VaR)**: Maximum potential loss at a confidence level
- **Expected Shortfall (ES/CVaR)**: Average loss beyond VaR threshold
- **Component VaR**: Each asset's contribution to total risk
- **Marginal VaR**: Sensitivity to small position changes
- **Incremental VaR**: Impact of adding/removing positions
- **Diversification Benefit**: Risk reduction from diversification

### Asset Classes Supported

- **Equities**: Individual stocks, ETFs, indices
- **Bonds**: Government, corporate, high yield
- **Forex**: Major currency pairs
- **Commodities**: Gold, oil, agricultural products

## Installation

```bash
npm install @simulators/var
```

## Quick Start

```typescript
import { VaRCalculator, PORTFOLIO_TEMPLATES } from '@simulators/var';

// Create calculator with a template portfolio
const calculator = new VaRCalculator();
calculator.setPositions(PORTFOLIO_TEMPLATES.find(t => t.id === 'balanced').positions);

// Generate historical data
calculator.generateHistoricalData(1); // 1 year

// Calculate VaR
const result = calculator.calculateVaR('historical', 0.95, 10);

console.log(`VaR (95%, 10-day): $${result.var.toFixed(2)}`);
console.log(`Expected Shortfall: $${result.expectedShortfall.toFixed(2)}`);
console.log(`Diversification Benefit: ${(result.diversificationBenefitPercent * 100).toFixed(1)}%`);
```

## API Reference

### VaRCalculator

Main class for VaR calculations.

```typescript
class VaRCalculator {
  constructor(positions?: Position[]);

  setPositions(positions: Position[]): void;
  addPosition(position: Position): void;
  removePosition(positionId: string): void;
  getPositions(): Position[];

  generateHistoricalData(years: 1 | 2 | 5): void;
  setAssetReturns(returns: AssetReturns[]): void;

  calculateVaR(
    method: 'historical' | 'variance-covariance' | 'monte-carlo',
    confidenceLevel: 0.90 | 0.95 | 0.99 | 0.995,
    timeHorizon: 1 | 10 | 21 | 252,
    options?: { numSimulations?: number; stressScenarios?: StressScenario[] }
  ): VaRResult;

  calculateAllMethods(
    confidenceLevel: ConfidenceLevel,
    timeHorizon: TimeHorizon,
    numSimulations?: number
  ): { historical: VaRResult; varianceCovariance: VaRResult; monteCarlo: VaRResult };

  getPortfolioSummary(): PortfolioSummary;
}
```

### Position

```typescript
interface Position {
  id: string;
  name: string;
  ticker: string;
  assetClass: 'equity' | 'bond' | 'forex' | 'commodity';
  quantity: number;
  currentPrice: number;
  currency: string;
  metadata?: PositionMetadata;
}
```

### VaRResult

```typescript
interface VaRResult {
  var: number;
  varPercent: number;
  expectedShortfall: number;
  expectedShortfallPercent: number;
  portfolioValue: number;
  componentVaR: ComponentVaR[];
  marginalVaR: MarginalVaR[];
  incrementalVaR: IncrementalVaR[];
  undiversifiedVaR: number;
  diversificationBenefit: number;
  diversificationBenefitPercent: number;
  distribution: DistributionData;
  correlationMatrix: CorrelationMatrix;
  stressTestResults?: StressTestResult[];
  method: VaRMethod;
  confidenceLevel: ConfidenceLevel;
  timeHorizon: TimeHorizon;
  calculationTime: number;
  calculatedAt: Date;
}
```

## Parameters

### Confidence Levels

| Level | Z-Score | Interpretation |
|-------|---------|----------------|
| 90% | 1.28 | 1 in 10 chance of exceeding |
| 95% | 1.645 | 1 in 20 chance (standard) |
| 99% | 2.326 | 1 in 100 chance (regulatory) |
| 99.5% | 2.576 | 1 in 200 chance |

### Time Horizons

| Days | Use Case |
|------|----------|
| 1 | Daily risk management |
| 10 | Basel III regulatory requirement |
| 21 | Monthly reporting (~1 month) |
| 252 | Annual risk assessment (~1 year) |

### VaR Scaling

VaR scales with the square root of time:

```
VaR_T = VaR_1 × √T
```

## Portfolio Templates

Pre-configured portfolios for quick start:

- **Conservative**: Bond-heavy, low volatility
- **Balanced**: 60/40 allocation
- **Aggressive**: Equity-heavy, high growth
- **Income**: Dividend/yield focused
- **Global**: International diversification

## Stress Scenarios

Built-in stress tests:

- Market Crash (2008-style)
- COVID-19 Crash (2020)
- Interest Rate Shock (+200bps)
- Inflation Surge
- Tech Sector Selloff
- Oil Price Shock
- Emerging Markets Crisis
- Black Swan Event

## Formulas

### Historical VaR

```
VaR_α = -Percentile(R, 1-α)
```

Where R is the series of historical portfolio returns.

### Variance-Covariance VaR

```
VaR = V × σ_p × z_α × √T
```

Where:
- V = Portfolio value
- σ_p = Portfolio standard deviation
- z_α = Normal quantile at confidence level α
- T = Time horizon in days

### Expected Shortfall

```
ES = E[L | L > VaR]
```

For normal distribution:
```
ES = V × σ × φ(z_α) / (1-α)
```

Where φ is the standard normal PDF.

### Component VaR

```
CVaR_i = w_i × β_i × VaR_p
```

Where β_i is the beta of asset i relative to the portfolio.

## Performance

| Method | 10K Simulations | 100K Simulations | 1M Simulations |
|--------|-----------------|------------------|----------------|
| Historical | ~50ms | ~100ms | ~500ms |
| Var-Cov | ~20ms | ~20ms | ~20ms |
| Monte Carlo | ~200ms | ~1.5s | ~15s |

## Regulatory Compliance

This tool supports Basel III/IV requirements:

- ✅ 10-day holding period
- ✅ 99% confidence level
- ✅ Expected Shortfall (ES) calculation
- ✅ Stress testing scenarios
- ✅ Component risk decomposition

## Limitations

- Uses simulated market data (not real-time)
- Assumes continuous returns
- Square root of time scaling assumes IID returns
- Does not model liquidity risk
- For educational purposes only

## Contributing

See the main repository README for contribution guidelines.

## License

MIT License - See LICENSE file for details.
