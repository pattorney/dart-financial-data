import React from 'react';
import { CompanyInfo } from '../types/financial';

interface CompanySelectorProps {
  selectedCompany: CompanyInfo | null;
  selectedYears: string[];
  onCompanyChange: (company: CompanyInfo) => void;
  onYearsChange: (years: string[]) => void;
}

export function CompanySelector({
  selectedCompany,
  selectedYears,
  onCompanyChange,
  onYearsChange
}: CompanySelectorProps): React.ReactElement {
  // Sample companies - you should replace this with your actual company list
  
  const sampleCompanies: CompanyInfo[] = [
    { corpCode: '00126380', corpName: '삼성전자', stockCode: '005930' },
    { corpCode: '00164779', corpName: 'SK하이닉스', stockCode: '000660' },
    { corpCode: '00164742', corpName: '현대자동차', stockCode: '005380' }
  ];

  // Available years (you might want to adjust this range)
  const availableYears = ['2023', '2022', '2021', '2020', '2019'];

  function handleCompanyChange(event: React.ChangeEvent<HTMLSelectElement>): void {
    const selectedCorpCode = event.target.value;
    const company = sampleCompanies.find(c => c.corpCode === selectedCorpCode);
    if (company) {
      onCompanyChange(company);
    }
  }

  function handleYearChange(event: React.ChangeEvent<HTMLSelectElement>): void {
    const selectedOptions = Array.from(event.target.selectedOptions).map(option => option.value);
    onYearsChange(selectedOptions);
  }

  return (
    <div className="flex flex-col md:flex-row gap-4 mb-8">
      <div className="flex-1">
        <label htmlFor="company" className="block text-sm font-medium text-white mb-1">
          기업 선택
        </label>
        <select
          id="company"
          className="w-full p-2 border border-gray-300 rounded-md text-black"
          value={selectedCompany?.corpCode || ''}
          onChange={handleCompanyChange}
        >
          <option value="">기업을 선택하세요</option>
          {sampleCompanies.map(company => (
            <option key={company.corpCode} value={company.corpCode}>
              {company.corpName} ({company.stockCode})
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1">
        <label htmlFor="years" className="block text-sm font-medium text-white mb-1">
          연도 선택 (다중 선택 가능)
        </label>
        <select
          id="years"
          multiple
          className="w-full p-2 border border-gray-300 rounded-md"
          value={selectedYears}
          onChange={handleYearChange}
          size={5}
        >
          {availableYears.map(year => (
            <option key={year} value={year}>
              {year}년
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
