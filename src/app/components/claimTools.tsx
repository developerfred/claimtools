/* eslint-disable    @typescript-eslint/no-unused-vars, react/no-unescaped-entities, @typescript-eslint/ban-ts-comment  */
'use client';

import React, { useState, useEffect } from 'react';
import {
    Loader2,
    CheckCircle,
    XCircle,
    AlertCircle,
    ExternalLink,
    Award,
    Wallet,
    Copy,
    RefreshCw,
    Zap,
    Info,
} from 'lucide-react';
import {
    useAccount,
    useContractWrite,
    useWaitForTransactionReceipt,
    useConfig,
} from 'wagmi';
import { waitForTransaction } from '@wagmi/core';

// Tipos
interface Token {
    id: string;
    contract_address: string;
    pool_address: string;
    created_at: string;
    estimated_rewards: string;
    contract_version: string;
    name: string;
    symbol: string;
}

interface ApiToken {
    tokenAddress?: string;
    address?: string;
    poolAddress?: string;
    createdAt?: string;
    estimatedRewards?: string;
    version?: string;
    name?: string;
    symbol?: string;
}

type ProcessingStatus = 'processing' | 'success' | 'error' | undefined;

// ABI do contrato ClankerRewardManager
const managerABI = [
    {
        name: 'syncUserRewards',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [{ name: 'user', type: 'address' }],
        outputs: [],
    },
    {
        name: 'getUserRewards',
        type: 'function',
        stateMutability: 'view',
        inputs: [{ name: 'user', type: 'address' }],
        outputs: [
            {
                type: 'tuple[]',
                components: [
                    { name: 'token', type: 'address' },
                    { name: 'positionId', type: 'uint256' },
                    { name: 'locker', type: 'address' },
                    { name: 'lastClaimTimestamp', type: 'uint256' },
                ],
            },
        ],
    },
    {
        name: 'claimAllRewards',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [{ name: 'user', type: 'address' }],
        outputs: [],
    },
    {
        name: 'claimSelectedRewards',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [
            { name: 'user', type: 'address' },
            { name: 'indices', type: 'uint256[]' },
        ],
        outputs: [],
    },
] as const;

// Endereço do contrato
const MANAGER_CONTRACT_ADDRESS = '0x0592Ab4d6E4D0850b3ef1AF91a984D6f3a7e8116' as const;

const ClaimTools: React.FC = () => {
    const { address, isConnected } = useAccount();
    const config = useConfig();

    const [tokens, setTokens] = useState<Token[]>([]);
    const [isLoadingTokens, setIsLoadingTokens] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [processingStatus, setProcessingStatus] = useState<
        Record<string, ProcessingStatus>
    >({});

    // Hook para sincronizar recompensas
    const {
        // @ts-ignore
        write: syncRewards,
        isPending: isSyncing,
        data: syncTxData,
    } = useContractWrite({

        // @ts-ignore
        address: MANAGER_CONTRACT_ADDRESS,
        abi: managerABI,
        functionName: 'syncUserRewards',
    });

    const { isLoading: isSyncProcessing } = useWaitForTransactionReceipt({
        // @ts-ignore
        hash: syncTxData?.hash,
        // @ts-ignore
        onSuccess: () => {
            if (address) fetchTokens(address);
        },
    });

    // Hook para reivindicar todas as recompensas
    const {
        // @ts-ignore
        write: writeClaimAllRewards,
        isPending: isClaimingAll,
        data: claimAllTxData,
    } = useContractWrite({
        // @ts-ignore
        address: MANAGER_CONTRACT_ADDRESS,
        abi: managerABI,
        functionName: 'claimAllRewards',
    });

    const { isLoading: isClaimAllProcessing } = useWaitForTransactionReceipt({
        // @ts-ignore
hash: claimAllTxData?.hash,
        // @ts-ignore
        onSuccess: () => {
            const successStatus: Record<string, ProcessingStatus> = {};
            tokens.forEach((token) => {
                successStatus[token.id] = 'success';
            });
            setProcessingStatus(successStatus);
        },
    });

    // @ts-ignore
    const { write: writeClaimSelectedRewards } = useContractWrite({
        // @ts-ignore
        address: MANAGER_CONTRACT_ADDRESS,
        abi: managerABI,
        functionName: 'claimSelectedRewards',
    });

    // Função para buscar tokens da API
    const fetchTokens = async (walletAddress: string | undefined) => {
        if (!walletAddress) {
            setError('Wallet not connected');
            return;
        }

        setIsLoadingTokens(true);
        setError(null);

        try {
            const response = await fetch(
                `https://www.clanker.world/api/tokens/fetch-deployed-by-address?address=${walletAddress}`
            );

            if (!response.ok) {
                throw new Error(`API request failed with status: ${response.status}`);
            }

            const data = (await response.json()) as ApiToken[];

            if (Array.isArray(data)) {
                const formattedTokens: Token[] = data.map((token, index) => ({
                    id: index.toString(),
                    contract_address: token.tokenAddress || token.address || '',
                    pool_address: token.poolAddress || '',
                    created_at: token.createdAt || new Date().toISOString(),
                    estimated_rewards: token.estimatedRewards || '0',
                    contract_version: token.version || 'v3',
                    name: token.name || 'Unknown Token',
                    symbol: token.symbol || '??',
                }));
                setTokens(formattedTokens);
            } else {
                setTokens([]);
                throw new Error('Invalid data format received from API');
            }
        } catch (error: unknown) {
            console.error('Error fetching tokens:', error);
            setError(
                `Failed to fetch tokens: ${error instanceof Error ? error.message : 'Unknown error'
                }`
            );
        } finally {
            setIsLoadingTokens(false);
        }
    };

    // Função para sincronizar recompensas
    const handleSyncRewards = () => {
        if (!address) {
            setError('Wallet not connected');
            return;
        }
        syncRewards({ args: [address] });
    };

    // Função para reivindicar todas as recompensas
    const handleClaimAllRewards = () => {
        if (!address || tokens.length === 0) {
            setError(
                tokens.length === 0 ? 'No tokens to claim' : 'Wallet not connected'
            );
            return;
        }

        const newStatus: Record<string, ProcessingStatus> = {};
        tokens.forEach((token) => {
            newStatus[token.id] = 'processing';
        });
        setProcessingStatus(newStatus);

        writeClaimAllRewards({ args: [address] });
    };

    // Função para reivindicar uma recompensa individual
    const handleClaimReward = (id: string) => {
        if (!address) {
            setError('Wallet not connected');
            return;
        }

        setProcessingStatus((prev) => ({
            ...prev,
            [id]: 'processing',
        }));

        const tokenId = parseInt(id);
        if (isNaN(tokenId)) {
            console.error(`Invalid token id: ${id}`);
            setProcessingStatus((prev) => ({ ...prev, [id]: 'error' }));
            return;
        }

        writeClaimSelectedRewards(
            { args: [address, [BigInt(tokenId)]] },
            {
                // @ts-ignore
                onSuccess: async (hash) => {
                    try {
                        const receipt = await waitForTransaction(config, { hash });
                        if (receipt.status === 'success') {
                            setProcessingStatus((prev) => ({ ...prev, [id]: 'success' }));
                        } else {
                            setProcessingStatus((prev) => ({ ...prev, [id]: 'error' }));
                        }
                    } catch (err) {
                        console.error(`Error waiting for transaction:`, err);
                        setProcessingStatus((prev) => ({ ...prev, [id]: 'error' }));
                    }
                },
                // @ts-ignore
                onError: (error) => {
                    console.error(`Error claiming reward for token ${id}:`, error);
                    setProcessingStatus((prev) => ({ ...prev, [id]: 'error' }));
                },
            }
        );
    };

    const resetError = () => setError(null);

    // Componente StatusBadge
    const StatusBadge: React.FC<{ status: ProcessingStatus }> = ({ status }) => {
        switch (status) {
            case 'processing':
                return (
                    <div className="flex items-center px-2 py-1 bg-white/10 border border-blue-500 text-blue-500 rounded text-xs">
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                        Processing
                    </div>
                );
            case 'success':
                return (
                    <div className="flex items-center px-2 py-1 bg-white/10 border border-green-500 text-green-500 rounded text-xs">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Claimed
                    </div>
                );
            case 'error':
                return (
                    <div className="flex items-center px-2 py-1 bg-white/10 border border-red-500 text-red-500 rounded text-xs">
                        <XCircle className="h-3 w-3 mr-1" />
                        Failed
                    </div>
                );
            default:
                return (
                    <div className="px-2 py-1 bg-white/10 border border-gray-500 text-gray-400 rounded text-xs">
                        Unclaimed
                    </div>
                );
        }
    };

    // Efeito para carregar tokens ao conectar a carteira
    useEffect(() => {
        if (address) fetchTokens(address);
    }, [address]);

    return (
        <div className="max-w-6xl mx-auto">
            {/* O restante do JSX permanece idêntico ao original */}
            <div className="mb-12">
                <h2 className="text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-500 to-violet-600">
                    CLANKER
                </h2>
                <h3 className="text-7xl font-black tracking-tighter -mt-2">REWARDS</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <div className="border border-white/10 backdrop-blur-sm bg-black/30 p-6 rounded-lg relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-900/20 to-black opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <h3 className="text-sm text-gray-400 mb-1 relative z-10">
                        Available Tokens
                    </h3>
                    <div className="flex items-end justify-between relative z-10">
                        <span className="text-5xl font-black tracking-tighter">
                            {tokens.length}
                        </span>
                        <div className="p-2 bg-fuchsia-500/10 rounded">
                            <Award className="h-6 w-6 text-fuchsia-500" />
                        </div>
                    </div>
                </div>

                <div className="border border-white/10 backdrop-blur-sm bg-black/30 p-6 rounded-lg relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-900/20 to-black opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <h3 className="text-sm text-gray-400 mb-1 relative z-10">
                        Est. Total Rewards
                    </h3>
                    <div className="flex items-end justify-between relative z-10">
                        <div>
                            <span className="text-5xl font-black tracking-tighter">
                                {tokens.length
                                    ? tokens
                                        .reduce(
                                            (sum, token) =>
                                                sum + parseFloat(token.estimated_rewards || '0'),
                                            0
                                        )
                                        .toFixed(4)
                                    : '0.0000'}
                            </span>
                            <span className="text-gray-400 text-lg ml-1">ETH</span>
                        </div>
                        <div className="p-2 bg-violet-500/10 rounded">
                            <Wallet className="h-6 w-6 text-violet-500" />
                        </div>
                    </div>
                </div>

                <div className="border border-white/10 backdrop-blur-sm bg-black/30 p-6 rounded-lg relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-900/20 to-violet-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <h3 className="text-sm text-gray-400 mb-1 relative z-10">
                        Claimed Rewards
                    </h3>
                    <div className="flex items-end justify-between relative z-10">
                        <div>
                            <span className="text-5xl font-black tracking-tighter">
                                {Object.values(processingStatus).filter((s) => s === 'success')
                                    .length}
                            </span>
                            <span className="text-gray-400 text-lg ml-1">
                                / {tokens.length}
                            </span>
                        </div>
                        <div className="p-2 bg-gradient-to-r from-fuchsia-500/10 to-violet-500/10 rounded">
                            <CheckCircle className="h-6 w-6 text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-500 to-violet-500" />
                        </div>
                    </div>
                </div>
            </div>

            <div className="border border-white/10 backdrop-blur-sm bg-black/30 rounded-lg overflow-hidden mb-12">
                <div className="p-6 border-b border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h3 className="text-xl font-bold mb-1">Claim Your Rewards</h3>
                        <p className="text-gray-400 text-sm">
                            View and claim all rewards from your Clanker tokens
                        </p>
                    </div>

                    <div className="flex gap-3 w-full md:w-auto">
                        <button
                            onClick={() => fetchTokens(address)}
                            disabled={isLoadingTokens}
                            className="px-4 py-2 border border-white/20 rounded backdrop-blur-sm bg-black/30 text-white hover:bg-white/10 transition-colors flex items-center justify-center gap-2 flex-1 md:flex-initial"
                        >
                            {isLoadingTokens ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading...
                                </>
                            ) : (
                                <>
                                    <RefreshCw className="h-4 w-4" />
                                    Load Tokens
                                </>
                            )}
                        </button>

                        <button
                            onClick={handleSyncRewards}
                            disabled={isSyncing || isSyncProcessing || !tokens.length}
                            className="px-4 py-2 border border-white/20 rounded backdrop-blur-sm bg-black/30 text-white hover:bg-white/10 transition-colors flex items-center justify-center gap-2 flex-1 md:flex-initial"
                        >
                            {isSyncing || isSyncProcessing ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Syncing...
                                </>
                            ) : (
                                <>
                                    <RefreshCw className="h-4 w-4" />
                                    Sync Rewards
                                </>
                            )}
                        </button>

                        <button
                            className="px-4 py-2 relative overflow-hidden rounded flex items-center justify-center gap-2 flex-1 md:flex-initial font-medium disabled:opacity-50"
                            disabled={
                                isClaimingAll || isClaimAllProcessing || tokens.length === 0
                            }
                            onClick={handleClaimAllRewards}
                        >
                            <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90"></span>
                            <span className="relative flex items-center gap-2">
                                {isClaimingAll || isClaimAllProcessing ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Claiming...
                                    </>
                                ) : (
                                    <>
                                        <Zap className="h-4 w-4" />
                                        Claim All
                                    </>
                                )}
                            </span>
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="p-4 flex items-start gap-3 border-b border-white/10 bg-red-950/30">
                        <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="text-sm text-red-300">{error}</p>
                            <button
                                onClick={resetError}
                                className="text-xs text-red-400 mt-1 hover:text-red-300"
                            >
                                Dismiss
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-4 flex items-start gap-3 border-b border-white/10 bg-gradient-to-r from-fuchsia-950/30 to-violet-950/30">
                    <Info className="h-5 w-5 text-fuchsia-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-gray-300">
                            First load your tokens, then sync with the contract to verify and
                            claim all your rewards. The sync step is required before claiming
                            rewards to ensure all your tokens are registered.
                        </p>
                    </div>
                </div>

                {tokens.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-white/10">
                            <thead className="bg-black/30">
                                <tr>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Token
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Pool
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Created
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Est. Rewards
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Version
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Status
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                                    >
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-black/20 backdrop-blur-sm divide-y divide-white/10">
                                {tokens.map((token) => (
                                    <tr
                                        key={token.id}
                                        className="hover:bg-white/5 transition-colors"
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 rounded flex items-center justify-center text-black font-bold text-sm mr-3 bg-gradient-to-br from-fuchsia-400 to-violet-400">
                                                    {token.symbol ? token.symbol.substring(0, 2) : '??'}
                                                </div>
                                                <div>
                                                    <div className="font-bold">
                                                        {token.name || 'Unknown Token'}
                                                    </div>
                                                    <div className="font-mono text-xs text-gray-500">
                                                        {token.contract_address
                                                            ? `${token.contract_address.substring(
                                                                0,
                                                                6
                                                            )}...${token.contract_address.substring(
                                                                token.contract_address.length - 4
                                                            )}`
                                                            : 'Unknown Address'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {token.pool_address ? (
                                                <a
                                                    href={`https://app.uniswap.org/#/pool/${token.pool_address}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-violet-400 hover:opacity-80 font-mono text-xs"
                                                >
                                                    {token.pool_address.substring(0, 6)}...
                                                    <ExternalLink className="ml-1 h-3 w-3 text-fuchsia-400" />
                                                </a>
                                            ) : (
                                                <span className="font-mono text-xs text-gray-500">
                                                    No Pool
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                                            {new Date(token.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-violet-400">
                                                {parseFloat(token.estimated_rewards || '0').toFixed(4)}{' '}
                                                ETH
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${token.contract_version === 'v3'
                                                        ? 'border border-fuchsia-500 text-fuchsia-500'
                                                        : 'border border-violet-500 text-violet-500'
                                                    }`}
                                            >
                                                {token.contract_version}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <StatusBadge status={processingStatus[token.id]} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <button
                                                className={`px-3 py-1 rounded text-sm font-medium ${processingStatus[token.id] === 'processing'
                                                        ? 'bg-white/5 text-blue-400 border border-blue-500'
                                                        : processingStatus[token.id] === 'success'
                                                            ? 'bg-white/5 text-gray-500 border border-gray-500 cursor-not-allowed'
                                                            : 'relative overflow-hidden group'
                                                    }`}
                                                onClick={() => handleClaimReward(token.id)}
                                                disabled={
                                                    processingStatus[token.id] === 'processing' ||
                                                    processingStatus[token.id] === 'success'
                                                }
                                            >
                                                {processingStatus[token.id] === 'processing' ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : processingStatus[token.id] === 'success' ? (
                                                    'Claimed'
                                                ) : (
                                                    <>
                                                        <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90"></span>
                                                        <span className="relative">Claim</span>
                                                    </>
                                                )}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20">
                        {isLoadingTokens ? (
                            <>
                                <div className="w-20 h-20 mb-6 relative">
                                    <div className="absolute inset-0 rounded-full border-t-2 border-fuchsia-500 animate-spin"></div>
                                    <div className="absolute inset-0 rounded-full border-r-2 border-violet-500 animate-ping opacity-30"></div>
                                </div>
                                <p className="text-xl font-bold mb-2">Loading your tokens...</p>
                                <p className="text-gray-400 text-sm">
                                    Searching Clanker contracts v2 & v3
                                </p>
                            </>
                        ) : (
                            <>
                                <Award size={64} className="text-gray-700 mb-6" />
                                <p className="text-xl font-bold mb-2">No tokens found</p>
                                <p className="text-gray-400 text-sm mb-8">
                                    Click "Load Tokens" to search for your tokens and available
                                    rewards
                                </p>
                                <button
                                    onClick={() => fetchTokens(address)}
                                    className="px-5 py-2 relative overflow-hidden rounded font-medium"
                                >
                                    <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600"></span>
                                    <span className="relative">Load Tokens</span>
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClaimTools;