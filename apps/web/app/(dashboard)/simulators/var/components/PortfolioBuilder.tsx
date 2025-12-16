'use client';

import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Briefcase,
  TrendingUp,
  Building,
  DollarSign,
  Gem,
  Search,
  X,
  ChevronDown,
} from 'lucide-react';
import type { Position, AssetClass, SimulatedAssetData, PortfolioTemplate } from '@simulators/var/types';
import { cn } from '@/lib/utils';
import { formatCurrency, formatPercent } from '@/lib/utils';

interface PortfolioBuilderProps {
  positions: Position[];
  onAddPosition: (position: Omit<Position, 'id'>) => void;
  onRemovePosition: (id: string) => void;
  onUpdatePosition: (id: string, updates: Partial<Position>) => void;
  onClearPositions: () => void;
  onLoadTemplate: (templateId: string) => void;
  availableAssets: SimulatedAssetData[];
  templates: PortfolioTemplate[];
  portfolioValue: number;
}

const ASSET_CLASS_ICONS: Record<AssetClass, React.ReactNode> = {
  equity: <TrendingUp className="w-4 h-4" />,
  bond: <Building className="w-4 h-4" />,
  forex: <DollarSign className="w-4 h-4" />,
  commodity: <Gem className="w-4 h-4" />,
};

const ASSET_CLASS_COLORS: Record<AssetClass, string> = {
  equity: 'text-risk-blue',
  bond: 'text-risk-green',
  forex: 'text-risk-yellow',
  commodity: 'text-orange-400',
};

export function PortfolioBuilder({
  positions,
  onAddPosition,
  onRemovePosition,
  onUpdatePosition,
  onClearPositions,
  onLoadTemplate,
  availableAssets,
  templates,
  portfolioValue,
}: PortfolioBuilderProps) {
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssetClass, setSelectedAssetClass] = useState<AssetClass | 'all'>('all');
  const [showTemplates, setShowTemplates] = useState(false);

  // Filter available assets
  const filteredAssets = useMemo(() => {
    return availableAssets.filter(asset => {
      const matchesSearch = searchQuery === '' ||
        asset.ticker.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesClass = selectedAssetClass === 'all' || asset.assetClass === selectedAssetClass;
      // Exclude already added assets
      const notAdded = !positions.some(p => p.ticker === asset.ticker);
      return matchesSearch && matchesClass && notAdded;
    });
  }, [availableAssets, searchQuery, selectedAssetClass, positions]);

  // Group positions by asset class
  const groupedPositions = useMemo(() => {
    const groups: Record<AssetClass, Position[]> = {
      equity: [],
      bond: [],
      forex: [],
      commodity: [],
    };
    positions.forEach(p => {
      groups[p.assetClass].push(p);
    });
    return groups;
  }, [positions]);

  const handleAddAsset = (asset: SimulatedAssetData) => {
    onAddPosition({
      name: asset.name,
      ticker: asset.ticker,
      assetClass: asset.assetClass,
      quantity: asset.assetClass === 'forex' ? 10000 : 10,
      currentPrice: asset.currentPrice,
      currency: asset.currency,
      metadata: asset.metadata,
    });
    setShowAssetSelector(false);
    setSearchQuery('');
  };

  return (
    <div className="bg-terminal-card border border-terminal-border rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-terminal-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-risk-green" />
          <h2 className="font-semibold text-text-primary">Portfolio Builder</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-lg text-risk-green">
            {formatCurrency(portfolioValue)}
          </span>
        </div>
      </div>

      {/* Templates Section */}
      <div className="px-4 py-3 border-b border-terminal-border bg-terminal-surface">
        <button
          onClick={() => setShowTemplates(!showTemplates)}
          className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
        >
          <span>Quick Start Templates</span>
          <ChevronDown className={cn(
            "w-4 h-4 transition-transform",
            showTemplates && "rotate-180"
          )} />
        </button>

        {showTemplates && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-2">
            {templates.map(template => (
              <button
                key={template.id}
                onClick={() => {
                  onLoadTemplate(template.id);
                  setShowTemplates(false);
                }}
                className={cn(
                  "p-3 rounded-lg border text-left transition-all hover:scale-[1.02]",
                  template.riskLevel === 'conservative' && "border-risk-green/30 hover:border-risk-green hover:bg-risk-green/5",
                  template.riskLevel === 'balanced' && "border-risk-yellow/30 hover:border-risk-yellow hover:bg-risk-yellow/5",
                  template.riskLevel === 'aggressive' && "border-risk-red/30 hover:border-risk-red hover:bg-risk-red/5"
                )}
              >
                <div className="font-medium text-sm text-text-primary">{template.name}</div>
                <div className="text-xs text-text-muted mt-1 line-clamp-2">{template.description}</div>
                <div className="flex items-center gap-2 mt-2">
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded",
                    template.riskLevel === 'conservative' && "bg-risk-green/10 text-risk-green",
                    template.riskLevel === 'balanced' && "bg-risk-yellow/10 text-risk-yellow",
                    template.riskLevel === 'aggressive' && "bg-risk-red/10 text-risk-red"
                  )}>
                    {template.riskLevel}
                  </span>
                  <span className="text-xs text-text-muted">
                    {template.positions.length} assets
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Positions List */}
      <div className="p-4 space-y-4 max-h-[400px] overflow-y-auto">
        {positions.length === 0 ? (
          <div className="text-center py-8 text-text-muted">
            <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No positions yet</p>
            <p className="text-xs mt-1">Add assets or load a template to get started</p>
          </div>
        ) : (
          Object.entries(groupedPositions).map(([assetClass, classPositions]) => {
            if (classPositions.length === 0) return null;

            return (
              <div key={assetClass}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={ASSET_CLASS_COLORS[assetClass as AssetClass]}>
                    {ASSET_CLASS_ICONS[assetClass as AssetClass]}
                  </span>
                  <span className="text-sm font-medium text-text-secondary capitalize">
                    {assetClass}
                  </span>
                  <span className="text-xs text-text-muted">
                    ({classPositions.length})
                  </span>
                </div>

                <div className="space-y-2">
                  {classPositions.map(position => (
                    <PositionRow
                      key={position.id}
                      position={position}
                      portfolioValue={portfolioValue}
                      onUpdate={(updates) => onUpdatePosition(position.id, updates)}
                      onRemove={() => onRemovePosition(position.id)}
                    />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 border-t border-terminal-border flex items-center justify-between">
        <button
          onClick={() => setShowAssetSelector(true)}
          className="flex items-center gap-2 px-4 py-2 bg-risk-green/10 text-risk-green rounded-lg hover:bg-risk-green/20 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-medium">Add Asset</span>
        </button>

        {positions.length > 0 && (
          <button
            onClick={onClearPositions}
            className="flex items-center gap-2 px-4 py-2 text-text-muted hover:text-risk-red transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-sm">Clear All</span>
          </button>
        )}
      </div>

      {/* Asset Selector Modal */}
      {showAssetSelector && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-terminal-card border border-terminal-border rounded-lg w-full max-w-2xl max-h-[80vh] overflow-hidden animate-fade-in">
            <div className="px-4 py-3 border-b border-terminal-border flex items-center justify-between">
              <h3 className="font-semibold text-text-primary">Select Asset</h3>
              <button
                onClick={() => {
                  setShowAssetSelector(false);
                  setSearchQuery('');
                }}
                className="text-text-muted hover:text-text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search and Filter */}
            <div className="px-4 py-3 border-b border-terminal-border space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by ticker or name..."
                  className="w-full pl-10 pr-4 py-2 bg-terminal-surface border border-terminal-border rounded-lg text-sm focus:outline-none focus:border-risk-green"
                />
              </div>

              <div className="flex gap-2">
                {(['all', 'equity', 'bond', 'forex', 'commodity'] as const).map(ac => (
                  <button
                    key={ac}
                    onClick={() => setSelectedAssetClass(ac)}
                    className={cn(
                      "px-3 py-1.5 rounded text-sm transition-colors",
                      selectedAssetClass === ac
                        ? "bg-risk-green/20 text-risk-green"
                        : "bg-terminal-surface text-text-secondary hover:text-text-primary"
                    )}
                  >
                    {ac === 'all' ? 'All' : ac.charAt(0).toUpperCase() + ac.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Asset List */}
            <div className="p-4 max-h-[400px] overflow-y-auto">
              {filteredAssets.length === 0 ? (
                <div className="text-center py-8 text-text-muted">
                  <p>No assets found</p>
                </div>
              ) : (
                <div className="grid gap-2">
                  {filteredAssets.map(asset => (
                    <button
                      key={asset.ticker}
                      onClick={() => handleAddAsset(asset)}
                      className="flex items-center gap-3 p-3 rounded-lg bg-terminal-surface border border-terminal-border hover:border-risk-green/50 transition-all text-left group"
                    >
                      <div className={cn("p-2 rounded-lg bg-terminal-card", ASSET_CLASS_COLORS[asset.assetClass])}>
                        {ASSET_CLASS_ICONS[asset.assetClass]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium text-text-primary">{asset.ticker}</span>
                          <span className="text-xs text-text-muted capitalize">{asset.assetClass}</span>
                        </div>
                        <div className="text-sm text-text-secondary truncate">{asset.name}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-sm text-text-primary">
                          {formatCurrency(asset.currentPrice, asset.currency)}
                        </div>
                        <div className="text-xs text-text-muted">
                          Vol: {formatPercent(asset.annualizedVolatility)}
                        </div>
                      </div>
                      <Plus className="w-5 h-5 text-risk-green opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Position Row Component
interface PositionRowProps {
  position: Position;
  portfolioValue: number;
  onUpdate: (updates: Partial<Position>) => void;
  onRemove: () => void;
}

function PositionRow({ position, portfolioValue, onUpdate, onRemove }: PositionRowProps) {
  const positionValue = position.quantity * position.currentPrice;
  const weight = portfolioValue > 0 ? positionValue / portfolioValue : 0;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-terminal-surface border border-terminal-border group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono font-medium text-text-primary">{position.ticker}</span>
          <span className="text-xs text-text-muted">{formatPercent(weight)}</span>
        </div>
        <div className="text-sm text-text-secondary truncate">{position.name}</div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          value={position.quantity}
          onChange={(e) => onUpdate({ quantity: parseFloat(e.target.value) || 0 })}
          className="w-20 px-2 py-1 bg-terminal-card border border-terminal-border rounded text-right font-mono text-sm focus:outline-none focus:border-risk-green"
          min="0"
          step={position.assetClass === 'forex' ? 1000 : 1}
        />
        <span className="text-xs text-text-muted">×</span>
        <span className="font-mono text-sm text-text-secondary w-20 text-right">
          {formatCurrency(position.currentPrice)}
        </span>
      </div>

      <div className="text-right min-w-[100px]">
        <div className="font-mono text-sm text-risk-green">
          {formatCurrency(positionValue)}
        </div>
      </div>

      <button
        onClick={onRemove}
        className="p-1.5 text-text-muted hover:text-risk-red transition-colors opacity-0 group-hover:opacity-100"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
