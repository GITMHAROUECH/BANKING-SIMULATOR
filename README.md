# Banking Simulator

Professional-grade financial simulation tools for risk management and education.

## VaR / Expected Shortfall Simulator

A comprehensive Value at Risk (VaR) and Expected Shortfall (ES) calculator comparable to industry-standard tools like Bloomberg PORT, RiskMetrics, and Moody's Analytics.

### Screenshots

![VaR Simulator Dashboard](docs/images/var-dashboard.png)

### Key Features

🎯 **Three Calculation Methods**
- Historical Simulation
- Variance-Covariance (Parametric)
- Monte Carlo Simulation

📊 **Comprehensive Risk Metrics**
- Value at Risk (VaR)
- Expected Shortfall (CVaR)
- Component VaR
- Marginal VaR
- Incremental VaR
- Diversification Benefit

📈 **Interactive Visualizations**
- P&L Distribution with VaR/ES markers
- Correlation Heatmap
- Risk Contribution Charts
- Stress Test Scenarios

🏦 **Multi-Asset Portfolio**
- Equities (Stocks, ETFs)
- Fixed Income (Bonds)
- Forex (Currency Pairs)
- Commodities (Gold, Oil)

⚡ **Professional Features**
- Basel III/IV Compliant Parameters
- Pre-built Portfolio Templates
- Real-time Calculations
- Export Capabilities

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/GITMHAROUECH/BANKING-SIMULATOR.git
cd BANKING-SIMULATOR

# Install dependencies
npm install

# Run development server
npm run dev
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Project Structure

```
banking-simulator/
├── apps/
│   └── web/                          # Next.js web application
│       └── app/
│           └── (dashboard)/
│               └── simulators/
│                   └── var/          # VaR Simulator UI
│                       ├── components/
│                       │   ├── PortfolioBuilder.tsx
│                       │   ├── MethodSelector.tsx
│                       │   ├── ParametersPanel.tsx
│                       │   ├── VaRResults.tsx
│                       │   └── VaRCharts.tsx
│                       ├── hooks/
│                       │   └── useVaRCalculation.ts
│                       └── page.tsx
├── packages/
│   └── simulators/
│       └── src/
│           └── var/                  # VaR Calculation Engine
│               ├── types.ts          # TypeScript definitions
│               ├── historical.ts     # Historical VaR method
│               ├── variance-covariance.ts
│               ├── monte-carlo.ts
│               ├── data-generator.ts # Simulated market data
│               ├── utils/
│               │   ├── statistics.ts # Statistical functions
│               │   └── correlation.ts
│               └── __tests__/        # Unit tests
└── docs/                             # Documentation
```

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **State**: React Hooks
- **Testing**: Jest

## Usage

### Using the VaR Calculator API

```typescript
import { VaRCalculator, PORTFOLIO_TEMPLATES } from '@simulators/var';

// Initialize with a template portfolio
const calculator = new VaRCalculator();
const balancedTemplate = PORTFOLIO_TEMPLATES.find(t => t.id === 'balanced');
calculator.setPositions(balancedTemplate.positions);

// Generate 1 year of historical data
calculator.generateHistoricalData(1);

// Calculate VaR (95% confidence, 10-day horizon)
const result = calculator.calculateVaR('historical', 0.95, 10);

console.log(`Portfolio Value: $${result.portfolioValue.toLocaleString()}`);
console.log(`VaR (95%, 10-day): $${result.var.toFixed(0)}`);
console.log(`Expected Shortfall: $${result.expectedShortfall.toFixed(0)}`);
console.log(`Diversification Benefit: ${(result.diversificationBenefitPercent * 100).toFixed(1)}%`);
```

### Comparing Methods

```typescript
// Calculate VaR using all three methods
const comparison = calculator.calculateAllMethods(0.95, 10, 50000);

console.log('Method Comparison:');
console.log(`  Historical: $${comparison.historical.var.toFixed(0)}`);
console.log(`  Var-Cov: $${comparison.varianceCovariance.var.toFixed(0)}`);
console.log(`  Monte Carlo: $${comparison.monteCarlo.var.toFixed(0)}`);
```

## Understanding VaR

### What is VaR?

Value at Risk (VaR) estimates the maximum potential loss of a portfolio over a specific time period at a given confidence level.

**Example**: A 10-day 95% VaR of $100,000 means:
> "There is a 95% probability that the portfolio will not lose more than $100,000 over the next 10 trading days."

### What is Expected Shortfall?

Expected Shortfall (ES), also known as Conditional VaR (CVaR), measures the average loss in the worst cases beyond VaR. It provides a more complete picture of tail risk.

### Calculation Methods

| Method | Pros | Cons | Best For |
|--------|------|------|----------|
| **Historical** | No distribution assumptions, captures fat tails | Needs sufficient data, past may not predict future | General portfolios with good historical data |
| **Variance-Covariance** | Fast, analytical | Assumes normality, underestimates tails | Quick estimates, linear portfolios |
| **Monte Carlo** | Flexible, handles complexity | Slow, model risk | Derivatives, complex instruments |

## Regulatory Context

This tool aligns with regulatory requirements:

- **Basel III**: 10-day holding period, 99% confidence
- **Basel IV**: Expected Shortfall as primary measure
- **FRTB**: Standardized and internal model approaches

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Disclaimer

This tool is for educational and demonstration purposes only. It uses simulated market data and should not be used for actual trading or risk management decisions. Always consult with qualified financial professionals for real investment decisions.

## Acknowledgments

- Financial formulas based on industry standards (RiskMetrics, Basel frameworks)
- Statistical methods from academic literature
- UI inspired by professional trading terminals

---

Built with ❤️ for the finance and education community.
