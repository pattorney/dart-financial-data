import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { CompanyInfo, FinancialData } from '../types/financial';

interface FinancialState {
  financialData: {
    [key: string]: FinancialData[]; // 연도별 데이터 저장
  };
  selectedCompany: CompanyInfo | null;
  selectedYears: string[];
  isLoading: boolean;
  error: string | null;
  fetchFinancialData: (params: {
    corp_code: string;
    bsns_year: string;
    reprt_code: string;
  }) => Promise<void>;
  setSelectedCompany: (company: CompanyInfo) => void;
  setSelectedYears: (years: string[]) => void;
  calculateFinancialRatios: (year: string) => FinancialRatios;
}

interface FinancialRatios {
  currentRatio: number;
  debtRatio: number;
  roe: number;
  operatingMargin: number;
}

const useFinancialStore = create<FinancialState>()(
  devtools(
    persist(
      (set, get) => ({
        financialData: {},
        selectedCompany: null,
        selectedYears: [],
        isLoading: false,
        error: null,
        
        setSelectedCompany: (company) => set({ selectedCompany: company }),
        setSelectedYears: (years) => set({ selectedYears: years }),
        
        fetchFinancialData: async (params: {
          corp_code: string;
          bsns_year: string;
          reprt_code: string;
        }) => {
          try {
            set({ isLoading: true, error: null });
            console.log('fetching financial data', params);
            
            const queryParams = new URLSearchParams({
              corp_code: params.corp_code,
              bsns_year: params.bsns_year,
              reprt_code: params.reprt_code,
            });

            const response = await fetch(`/api/financial-data?${queryParams}`);
            console.log('response', response);
            
            if (!response.ok) {
              throw new Error('데이터 조회 실패');
            }
            
            const data = await response.json();
            console.log('data', data);
            set((state) => ({
              financialData: {
                ...state.financialData,
                [params.bsns_year]: data.list || [],
              },
            }));
          } catch (error) {
            set({ error: (error as Error).message });
          } finally {
            set({ isLoading: false });
          }
        },

        calculateFinancialRatios: (year: string) => {
          console.log('calculating financial ratios for year', year);
          const data = get().financialData[year];
          if (!data) return { currentRatio: 0, debtRatio: 0, roe: 0, operatingMargin: 0 };

          const findAmount = (accountName: string): number => {
            const account = data.find(item => item.account_nm === accountName);
            return account ? parseInt(account.thstrm_amount) : 0;
          };

          const currentAssets = findAmount('유동자산');
          const currentLiabilities = findAmount('유동부채');
          const totalLiabilities = findAmount('부채총계');
          const totalEquity = findAmount('자본총계');
          const netIncome = findAmount('당기순이익');
          const operatingIncome = findAmount('영업이익');
          const revenue = findAmount('매출액');

          console.log('currentAssets', currentAssets);
          console.log('currentLiabilities', currentLiabilities);
          console.log('totalLiabilities', totalLiabilities);
          console.log('totalEquity', totalEquity);
          console.log('netIncome', netIncome);
          console.log('operatingIncome', operatingIncome);
          console.log('revenue', revenue);

          return {
            currentRatio: currentLiabilities ? (currentAssets / currentLiabilities) * 100 : 0,
            debtRatio: totalEquity ? (totalLiabilities / totalEquity) * 100 : 0,
            roe: totalEquity ? (netIncome / totalEquity) * 100 : 0,
            operatingMargin: revenue ? (operatingIncome / revenue) * 100 : 0,
          };
        },
      }),
      {
        name: 'financial-store',
        partialize: (state) => ({
          selectedCompany: state.selectedCompany,
          selectedYears: state.selectedYears,
        }),
      }
    )
  )
);

export default useFinancialStore;
