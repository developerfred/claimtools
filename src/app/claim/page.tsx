'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAccount } from 'wagmi'
import {  AlertCircle } from 'lucide-react'
import { checkWhitelistAccess } from '../../lib/whitelistUtils'
import ClaimTools from '../components/claimTools'
import NoiseBackground from '../components/NoiseBackground'

export default function ClaimPage() {
    const router = useRouter()
    const { address, isConnected } = useAccount()

    const [isVerifying, setIsVerifying] = useState(true)
    const [isWhitelisted, setIsWhitelisted] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const verifyAccess = async () => {
            if (!isConnected || !address) {
                setIsVerifying(false)
                return
            }

            try {
                setIsVerifying(true)
                const hasAccess = await checkWhitelistAccess(address)

                setIsWhitelisted(hasAccess)
                if (!hasAccess) {
                    setTimeout(() => {
                        router.push('/')
                    }, 2000)
                }
            } catch (err) {
                console.error('Error verifying whitelist access:', err)
                setError('Failed to verify your access. Please try again.')
                setIsWhitelisted(false)
            } finally {
                setIsVerifying(false)
            }
        }

        verifyAccess()
    }, [address, isConnected, router])

    return (
        <div className="min-h-screen bg-black text-white overflow-hidden relative">
            <NoiseBackground />

            {/* Accent color blurs */}
            <div className="fixed left-1/4 top-0 w-[500px] h-[500px] rounded-full bg-fuchsia-600 opacity-20 blur-[150px] -translate-y-1/2"></div>
            <div className="fixed right-1/4 bottom-0 w-[500px] h-[500px] rounded-full bg-violet-600 opacity-20 blur-[150px] translate-y-1/2"></div>

            <main className="container mx-auto px-4 pb-24 pt-8 relative z-10">
                {isVerifying ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="w-20 h-20 mb-6 relative">
                            <div className="absolute inset-0 rounded-full border-t-2 border-fuchsia-500 animate-spin"></div>
                            <div className="absolute inset-0 rounded-full border-r-2 border-violet-500 animate-ping opacity-30"></div>
                        </div>
                        <p className="text-xl font-bold mb-2">Verifying your access...</p>
                        <p className="text-gray-400 text-sm">Checking whitelist status</p>
                    </div>
                ) : !isConnected ? (
                    <div className="max-w-2xl mx-auto py-12 text-center">
                        <h2 className="text-4xl font-black mb-6">Connect Your Wallet</h2>
                        <p className="text-gray-400 mb-8">
                            Please connect your wallet to access ClaimTools.
                        </p>
                    </div>
                ) : !isWhitelisted ? (
                    <div className="max-w-2xl mx-auto py-12">
                        <div className="border border-white/10 backdrop-blur-sm bg-black/30 rounded-lg overflow-hidden p-8">
                            <div className="flex flex-col items-center">
                                <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                                    <AlertCircle size={32} className="text-red-500" />
                                </div>
                                <h3 className="text-2xl font-bold mb-2">Access Denied</h3>
                                <p className="text-gray-400 text-center mb-6">
                                    Your wallet is not on the ClaimTools whitelist. Redirecting to whitelist page...
                                </p>

                                {error && (
                                    <div className="p-4 mb-6 flex items-start gap-3 border border-white/10 bg-red-950/20 rounded-lg w-full">
                                        <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-sm text-red-300">{error}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <ClaimTools />
                )}
            </main>
        </div>
    )
}