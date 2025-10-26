import { NextRequest, NextResponse } from 'next/server';

interface QueryParams {
  corp_code: string;
  bsns_year: string;
  reprt_code: string;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const params: QueryParams = {
      corp_code: searchParams.get('corp_code') || '',
      bsns_year: searchParams.get('bsns_year') || '',
      reprt_code: searchParams.get('reprt_code') || '',
    };

    // Validate required parameters
    if (!params.corp_code || !params.bsns_year || !params.reprt_code) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const apiUrl = new URL('https://opendart.fss.or.kr/api/fnlttSinglAcnt.json');

    apiUrl.searchParams.append('crtfc_key', process.env.API_KEY!);
    Object.entries(params).forEach(([key, value]) => {
      apiUrl.searchParams.append(key, value);
    });

    const response = await fetch(apiUrl.toString());
    
    if (!response.ok) {
      throw new Error('OpenDART API request failed');
    }

    const data = await response.json();
    const returnData = JSON.stringify(data);
    return new Response(returnData);
    //return NextResponse.json(data);  위 두 줄과 동일 내용

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch financial data' },
      { status: 500 }
    );
  }
}
