/* eslint-disable  @typescript-eslint/no-explicit-any,@typescript-eslint/ban-ts-comment  */
import { NextRequest, NextResponse } from 'next/server';

// @ts-ignore 
export async function GET(
    request: NextRequest,
    { params }: any
) {
    const address = params.address;

    // Validate address is a single string
    if (typeof address !== 'string') {
        return NextResponse.json(
            { error: 'Invalid address parameter' },
            { status: 400 }
        );
    }

    try {
        const response = await fetch(
            `https://www.clanker.world/api/tokens/fetch-deployed-by-address?address=${address}`,
            {
                headers: { 'Content-Type': 'application/json', 'Origin': 'https://www.clanker.world' },                
                cache: 'no-store',
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`API Error: ${response.status} - ${errorText}`);
            return NextResponse.json(
                { error: `API request failed with status: ${response.status}` },
                { status: response.status }
            );
        }

        const data = await response.json();
        return NextResponse.json(data);

    } catch (error: unknown) {
        console.error(`Error fetching data for address ${address}:`, error);
        return NextResponse.json(
            { error: `Failed to fetch data: ${error instanceof Error ? error.message : 'Unknown error'}` },
            { status: 500 }
        );
    }
}