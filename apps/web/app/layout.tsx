import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VaR / Expected Shortfall Simulator | Banking Simulator',
  description: 'Professional-grade Value at Risk and Expected Shortfall calculator for market risk analysis',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-terminal-bg text-text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
