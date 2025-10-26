import { NextRequest, NextResponse } from 'next/server';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { parseString } from 'xml2js';
import { promisify } from 'util';
import { readFile } from 'fs/promises';
import path from 'path';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const parseXmlString = promisify(parseString);

interface CompanyCode {
  corp_code: string;
  corp_name: string;
  stock_code: string;
}

interface ProcessedData {
  companyName: string;
  yearsInBusiness: string;
  cashFlow: string;
  employees: string;
  researchCost: string;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Read the uploaded CSV file
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const csvContent = await file.text();
    
    // Parse CSV
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
    });

    // Read and parse CORPCODE.xml
    const xmlPath = path.join(process.cwd(), 'data', 'CORPCODE.xml');
    const xmlContent = await readFile(xmlPath, 'utf-8');
    const xmlData = await parseXmlString(xmlContent);
    const companies = xmlData.result.list.map((item: any) => ({
      corp_code: item.corp_code[0],
      corp_name: item.corp_name[0],
      stock_code: item.stock_code[0].trim(),
    })).reverse();

    // Process each company
    const processedData: ProcessedData[] = await Promise.all(
      records.map(async (record: any) => {
        const companyName = record['회사명'];
        if( companyName === '방림') {
          console.log('companyName', companyName);
          console.log('companies', companies);
        }
        //find the company existing in the CORPCODE.xml. when there are multiple companies with the same name, find the latest one.
        let company = companies.filter(c => {
            let found = false;
            if( !c?.corp_name || !companyName) {
                return false;
            }
            if (c?.corp_name?.trim() === companyName.trim()) {
                found = true;
            }
            return found;
        });
        //if there are multiple companies with the same name, find the one with no null of stock_code
        if (company.length > 1) {
            console.log('multiple companies found', company);
            company = company.filter(c => c.stock_code !== '' && c.stock_code !== null);
            if ( company.length === 0) {
                company = company[company.length - 1];
            }
            console.log('filtered company', company);
        } else if (company.length === 0) {
            return {
                companyName,
                yearsInBusiness: '',
                cashFlow: '',
                employees: '',
                researchCost: '',
            };
        } 
        if (company?.length === 1) {
            company = company[0];
        }

        // const company = companies.find(c => {
        //     let found = false;
        //     if( !c?.corp_name || !companyName) {
        //         return false;
        //     }
        //     if (c?.corp_name?.trim() === companyName.trim()) {
        //         found = true;
        //     }
        //     return found;
        // });
        
        if (!company) {
          return {
            companyName,
            yearsInBusiness: '',
            cashFlow: '',
            employees: '',
            researchCost: '',
          };
        }

        try {
          // Fetch company details
          await wait(100);
          const companyData = await fetchCompanyData(company.corp_code);
          await wait(100);
          const financialData = await fetchFinancialData(company.corp_code, '2020');
          await wait(100);
          const employeeData = await fetchEmployeeData(company.corp_code, '2020');
          await wait(100);

          const result = {
            companyName,
            yearsInBusiness: calculateYearsInBusiness(companyData.est_dt),
            cashFlow: extractCashFlow(financialData),
            employees: extractEmployeeCount(employeeData),
            researchCost: extractResearchCost(financialData),
          };
          if (companyName === 'NI스틸') {
            console.log('result', result);
            console.log('financialData', financialData);
          }
          return result;
        } catch (error) {
          console.error(`Error processing ${companyName}:`, error);
          return {
            companyName,
            yearsInBusiness: '',
            cashFlow: '',
            employees: '',
            researchCost: '',
          };
        }
      })
    );

    // Convert to CSV
    const csvOutput = stringify(processedData, {
      header: true,
      columns: {
        companyName: '회사명',
        yearsInBusiness: '회사존속년수(2020-창립연도)',
        cashFlow: '영업에 의한 현금흐름',
        employees: '종업원수',
        researchCost: '연구개발비',
      },
    });

    return new NextResponse(csvOutput, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=result.csv',
      },
    });

  } catch (error) {
    console.error('Error processing CSV:', error);
    return NextResponse.json(
      { error: 'Failed to process CSV file' },
      { status: 500 }
    );
  }
}

async function fetchCompanyData(corpCode: string): Promise<any> {
  const response = await fetch(
    `https://opendart.fss.or.kr/api/company.json?crtfc_key=${process.env.API_KEY}&corp_code=${corpCode}`
  );
  return response.json();
}

async function fetchFinancialData(corpCode: string, year: string): Promise<any> {
  const response = await fetch(
    `https://opendart.fss.or.kr/api/fnlttSinglAcntAll.json?crtfc_key=${process.env.API_KEY}&corp_code=${corpCode}&bsns_year=${year}&reprt_code=11011&fs_div=CFS`
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch financial data: ${response.statusText}`);
  }
  const data = await response.json();
//   console.log('financial data', data);
  if (data.status === '000') {
    return data;
  } else {
    const response = await fetch(
        `https://opendart.fss.or.kr/api/fnlttSinglAcntAll.json?crtfc_key=${process.env.API_KEY}&corp_code=${corpCode}&bsns_year=${year}&reprt_code=11011&fs_div=OFS`
    );
    if (!response.ok) {
        throw new Error(`Failed to fetch financial data: ${response.statusText}`);
    }
    const data = await response.json();
    return data;
  }
}

async function fetchEmployeeData(corpCode: string, year: string): Promise<any> {
  const response = await fetch(
    `https://opendart.fss.or.kr/api/empSttus.json?crtfc_key=${process.env.API_KEY}&corp_code=${corpCode}&bsns_year=${year}&reprt_code=11011`
  );
  const data = await response.json();
//   console.log('employee data', data);
  return data;
}

function calculateYearsInBusiness(estDate: string): string {
  if (!estDate) return '';
  const establishmentYear = parseInt(estDate.substring(0, 4));
  return (2020 - establishmentYear).toString();
}

function extractCashFlow(data: any): string {
  // Implement extraction logic based on API response structure
//   console.log('cashflow data', data);
  if (data.status === '000') {  
    const cashFlow = data.list.find((item: any) => item.account_id === 'ifrs-full_CashFlowsFromUsedInOperatingActivities'
        || item.account_nm === '영업활동으로 인한 순현금흐름'
    );
    return cashFlow ? cashFlow.thstrm_amount : '';
  } else {
    return '';
  }
}

function extractEmployeeCount(data: any): string {
  // Implement extraction logic based on API response structure
//   console.log('employee data', data);
  if (data.status === '000') {
    const employeeCount = data.list.reduce((sum: number, item: any) => sum + parseInt(item.sm), 0);
    return employeeCount.toString();
  } else {
    return '';
  }
}

function extractResearchCost(data: any): string {
  // Implement extraction logic based on API response structure
  if (data.status === '000') {
    // console.log('research cost data', data);
    const researchCost = data.list.find((item: any) => {
        let found = false;
        if (item.account_id === 'ifrs-full_ResearchAndDevelopmentExpenses' 
            || item.account_id === 'dart_ResearchExpense'
            || item.account_id === 'dart_OrdinaryDevelopmentExpense'
            || item.account_nm === '연구개발비'
            || item.account_nm === '경상연구개발비'
            || item.account_nm.includes('연구개발비')
        ) {
            found = true;
        }
        return found;
    });
    return researchCost ? researchCost.thstrm_amount : '';
  } else {
    return '';
  }
}
