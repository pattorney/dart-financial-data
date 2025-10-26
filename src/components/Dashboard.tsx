"use client";

import React, { useEffect, useState, Suspense } from "react";
import dynamic from "next/dynamic";
import useFinancialStore from "../store/useFinancialStore";
import { CompanySelector } from "./company-selector";
import { CompanyInfo } from "../types/financial";

const DynamicFinancialRatioCard = dynamic(
  () => import("./financial-ratio-card").then((mod) => mod.FinancialRatioCard),
  {ssr: false, loading: () => <div>Loading...</div>}
);

const DynamicFinancialChart = dynamic(
  () => import("./financial-chart").then((mod) => mod.FinancialChart),
  {ssr: false, loading: () => <div>Loading chart...</div>}
);

export default function Dashboard(): React.ReactElement {
  const [isClient, setIsClient] = useState(false);
  const {
    selectedCompany,
    selectedYears,
    calculateFinancialRatios,
    fetchFinancialData,
    isLoading,
    error,
    setSelectedCompany,
    setSelectedYears,
  } = useFinancialStore();

  useEffect(() => {
    setIsClient(true);
    if (selectedCompany && selectedYears.length > 0) {
      selectedYears.forEach((year) => {
        fetchFinancialData({
          corp_code: selectedCompany.corpCode,
          bsns_year: year,
          reprt_code: "11011",
        });
      });
    }
  }, [selectedCompany, selectedYears, fetchFinancialData]);

  const chartData = selectedYears.map((year) => ({
    year,
    ...calculateFinancialRatios(year),
  }));

  const latestRatios =
    selectedYears.length > 0
      ? calculateFinancialRatios(selectedYears[selectedYears.length - 1])
      : null;

  function handleCompanyChange(company: CompanyInfo): void {
    setSelectedCompany(company);
  }

  function handleYearsChange(years: string[]): void {
    setSelectedYears(years);
  }

  if (!isClient) {
    return <div className="text-center">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">기업 재무분석 대시보드</h1>
        {selectedCompany && (
          <p className="text-xl text-gray-600" suppressHydrationWarning>
            {selectedCompany.corpName} ({selectedCompany.stockCode})
          </p>
        )}
      </header>

      <CompanySelector
        selectedCompany={selectedCompany}
        selectedYears={selectedYears}
        onCompanyChange={handleCompanyChange}
        onYearsChange={handleYearsChange}
      />

      {isLoading && <div className="text-center">데이터를 불러오는 중...</div>}

      {error && <div className="text-red-500">{error}</div>}

      {(!selectedCompany || selectedYears.length === 0) && (
        <div className="text-center mt-4">회사와 연도를 선택해주세요.</div>
      )}

      {latestRatios && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Suspense fallback={<div>Loading...</div>}>
            <DynamicFinancialRatioCard
              title="유동비율"
              value={latestRatios.currentRatio}
              description="기업의 단기 지급능력을 나타내는 지표"
              trend={latestRatios.currentRatio > 150 ? "up" : "down"}
            />
            <DynamicFinancialRatioCard
              title="부채비율"
              value={latestRatios.debtRatio}
              description="기업의 재무구조 건전성을 나타내는 지표"
              trend={latestRatios.debtRatio < 200 ? "up" : "down"}
            />
            <DynamicFinancialRatioCard
              title="자기자본이익률(ROE)"
              value={latestRatios.roe}
              description="자기자본 대비 순이익 비율"
              trend={latestRatios.roe > 10 ? "up" : "down"}
            />
            <DynamicFinancialRatioCard
              title="영업이익률"
              value={latestRatios.operatingMargin}
              description="매출액 대비 영업이익 비율"
              trend={latestRatios.operatingMargin > 10 ? "up" : "down"}
            />
          </Suspense>
        </div>
      )}

      {chartData.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">재무비율 추이</h2>
          <Suspense fallback={<div>Loading chart...</div>}>
            <DynamicFinancialChart data={chartData} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
