import React from 'react';

interface FinancialRatioCardProps {
  title: string;
  value: number;
  description: string;
  trend: 'up' | 'down' | 'neutral';
}

export function FinancialRatioCard({
  title,
  value,
  description,
  trend
}: FinancialRatioCardProps): React.ReactElement {
  function getTrendColor(): string {
    switch (trend) {
      case 'up': return 'text-green-500';
      case 'down': return 'text-red-500';
      default: return 'text-gray-500';
    }
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-lg font-semibold mb-2 text-black">{title}</h3>
      <div className={`text-3xl font-bold ${getTrendColor()}`}>
        {value.toFixed(2)}%
      </div>
      <p className="text-gray-600 mt-2">{description}</p>
    </div>
  );
}
