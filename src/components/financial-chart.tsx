import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface ChartData {
  year: string;
  currentRatio: number;
  debtRatio: number;
  roe: number;
  operatingMargin: number;
}

interface FinancialChartProps {
  data: ChartData[];
}

export function FinancialChart({ data }: FinancialChartProps): React.ReactElement {
  return (
    <LineChart width={800} height={400} data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
      <XAxis dataKey="year" />
      <YAxis />
      <Tooltip />
      <Legend />
      <Line type="monotone" dataKey="currentRatio" name="유동비율" stroke="#8884d8" />
      <Line type="monotone" dataKey="debtRatio" name="부채비율" stroke="#82ca9d" />
      <Line type="monotone" dataKey="roe" name="ROE" stroke="#ffc658" />
      <Line type="monotone" dataKey="operatingMargin" name="영업이익률" stroke="#ff7300" />
    </LineChart>
  );
}
