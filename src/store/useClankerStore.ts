/*eslint-disable  @typescript-eslint/ban-ts-comment */


import { create } from 'zustand';
import { ethers } from 'ethers';

const managerABI = [
    "function syncUserRewards(address user) external",
    "function getUserRewards(address user) external view returns (tuple(address token, uint256 positionId, address locker, uint256 lastClaimTimestamp)[] memory)",
    "function claimAllRewards(address user) external",
    "function claimSelectedRewards(address user, uint256[] calldata indices) external"
];


const MANAGER_CONTRACT_ADDRESS = "0x0592Ab4d6E4D0850b3ef1AF91a984D6f3a7e8116"; 

const useClankerStore = create((set, get) => ({
    // State
    tokens: [],
    isLoadingTokens: false,
    isSyncing: false,
    isClaimingAll: false,
    processingStatus: {},
    error: null,

    // Actions
    resetError: () => set({ error: null }),

    // Fetch tokens from Cla    nker API
    // @ts-ignore
    fetchTokens: async (address) => {
        if (!address) {
            set({ error: 'Wallet not connected' });
            return;
        }

        set({ isLoadingTokens: true, error: null });

        try {
            
            const response = await fetch(`/api/tokens/${address}`);

            if (!response.ok) {
                throw new Error(`API request failed with status: ${response.status}`);
            }

            const data = await response.json();

            if (data && Array.isArray(data)) {
                // Format the tokens data
                const formattedTokens = data.map((token, index) => ({
                    id: index.toString(),
                    contract_address: token.tokenAddress || token.address || '',
                    pool_address: token.poolAddress || '',
                    created_at: token.createdAt || new Date().toISOString(),
                    estimated_rewards: token.estimatedRewards || '0',
                    contract_version: token.version || 'v3',
                    name: token.name || 'Unknown Token',
                    symbol: token.symbol || '??'
                }));

                set({ tokens: formattedTokens });
            } else {
                set({ tokens: [] });
                throw new Error('Invalid data format received from API');
            }
        } catch (error) {
            console.error('Error fetching tokens:', error);
            // @ts-ignore
            set({ error: `Failed to fetch tokens: ${error.message}` });
            // Keep old tokens data if there was an error
        } finally {
            set({ isLoadingTokens: false });
        }
    },

    // Sync user rewards with the ClankerRewardManager contract
    // @ts-ignore
    syncRewards: async (address) => {
        if (!address || !window.ethereum) {
            set({ error: 'Wallet not connected or Ethereum provider not available' });
            return;
        }

        set({ isSyncing: true, error: null });

        try {
            // @ts-ignore
            const provider = new ethers.providers.Web3Provider(window.ethereum);
            const signer = provider.getSigner();
            const contract = new ethers.Contract(MANAGER_CONTRACT_ADDRESS, managerABI, signer);

            // Call the syncUserRewards function
            const tx = await contract.syncUserRewards(address);

            // Wait for the transaction to be mined
            await tx.wait();

            // After sync, fetch tokens again to get updated data
            // @ts-ignore
            await get().fetchTokens(address);

        } catch (error) {
            console.error('Error syncing rewards:', error);
            // @ts-ignore
            set({ error: `Failed to sync rewards: ${error.message}` });
        } finally {
            set({ isSyncing: false });
        }
    },

    // Claim all rewards using the contract
    // @ts-ignore
    claimAllRewards: async (address) => {
        // @ts-ignore
        const { tokens } = get();

        if (!address || !window.ethereum || tokens.length === 0) {
            set({
                error: tokens.length === 0
                    ? 'No tokens to claim'
                    : 'Wallet not connected or Ethereum provider not available'
            });
            return;
        }

        set({ isClaimingAll: true, error: null });

        try {
            // @ts-ignore
            const provider = new ethers.providers.Web3Provider(window.ethereum);
            const signer = provider.getSigner();
            const contract = new ethers.Contract(MANAGER_CONTRACT_ADDRESS, managerABI, signer);

            // Set all tokens to processing state
            const newStatus = {};
            // @ts-ignore
            tokens.forEach(token => {
                // @ts-ignore
                newStatus[token.id] = 'processing';
            });
            set({ processingStatus: newStatus });

            // Call the claimAllRewards function
            const tx = await contract.claimAllRewards(address);

            // Wait for the transaction to be mined
            await tx.wait();

            // Update status to success for all tokens
            const successStatus = {};
            // @ts-ignore
            tokens.forEach(token => {
                // @ts-ignore
                successStatus[token.id] = 'success';
            });
            set({ processingStatus: successStatus });

        } catch (error) {
            console.error('Error claiming all rewards:', error);
            // @ts-ignore
            set({ error: `Failed to claim rewards: ${error.message}` });

            // Set failed status for all tokens
            const failedStatus = {};
            // @ts-ignore
            tokens.forEach(token => {
                // @ts-ignore
                failedStatus[token.id] = 'error';
            });
            set({ processingStatus: failedStatus });
        } finally {
            set({ isClaimingAll: false });
        }
    },

    // Claim a single reward
    // @ts-ignore
    claimReward: async (id, address) => {
        if (!address || !window.ethereum) {
            set({ error: 'Wallet not connected or Ethereum provider not available' });
            return;
        }
        // @ts-ignore
        set(state => ({
            processingStatus: {
                ...state.processingStatus,
                [id]: 'processing'
            }
        }));

        try {
            // @ts-ignore
            const provider = new ethers.providers.Web3Provider(window.ethereum);
            const signer = provider.getSigner();
            const contract = new ethers.Contract(MANAGER_CONTRACT_ADDRESS, managerABI, signer);

            // Claim the specific reward by index
            const tx = await contract.claimSelectedRewards(address, [parseInt(id)]);

            // Wait for the transaction to be mined
            await tx.wait();
            // @ts-ignore
            set(state => ({
                processingStatus: {
                    ...state.processingStatus,
                    [id]: 'success'
                }
            }));

        } catch (error) {
            console.error(`Error claiming reward for token ${id}:`, error);
            // @ts-ignore
            set(state => ({
                processingStatus: {
                    ...state.processingStatus,
                    [id]: 'error'
                }
            }));
        }
    }
}));

export default useClankerStore;