/* eslint-disable  @typescript-eslint/no-unused-vars */
'use client'

import { wagmiAdapter, projectId } from '@/config'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createAppKit } from '@reown/appkit/react'
import { base } from '@reown/appkit/networks'
import React, { type ReactNode } from 'react'
import { cookieToInitialState, WagmiProvider, type Config } from 'wagmi'


const queryClient = new QueryClient()

if (!projectId) {
    throw new Error('Project ID is not defined')
}


const metadata = {
    name: 'ClaimTools',
    description: 'Manage and claim your Clanker rewards',
    url: 'https://claimtools.xyz', 
    icons: ['https://claimtools.xyz/logo.png']
}



const modal = createAppKit({
    adapters: [wagmiAdapter],
    projectId,
    networks: [base],
    defaultNetwork: base, 
    metadata: metadata,
    features: {
        analytics: true, 
    }
})


function ContextProvider({ children, cookies }: { children: ReactNode; cookies: string | null }) {
    const initialState = cookieToInitialState(wagmiAdapter.wagmiConfig as Config, cookies)

    return (
        <WagmiProvider config={wagmiAdapter.wagmiConfig as Config} initialState={initialState}>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </WagmiProvider>
    )
}

export default ContextProvider