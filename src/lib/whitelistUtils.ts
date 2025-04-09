import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabase = createClient(supabaseUrl, supabaseKey)

/**
 * Normalizes an Ethereum address for consistent database comparison
 * @param address Wallet address to normalize
 * @returns Normalized address in lowercase without '0x' prefix
 */
const normalizeAddress = (address: string): string => {
    if (!address) return '';
    // Remove '0x' prefix if present and convert to lowercase
    return address.toLowerCase().replace(/^0x/, '');
}

/**
 * Check if an address is whitelisted
 * @param address Wallet address to check
 * @returns Promise<boolean> True if the address is whitelisted
 */
export const checkWhitelistAccess = async (address: string): Promise<boolean> => {
    if (!address) return false;

    const normalizedAddress = normalizeAddress(address);

    try {
        // First try with the normalized address (without 0x)
        const { data: initialData, error } = await supabase
            .from('whitelist')
            .select('*')
            .eq('wallet_address', normalizedAddress)
            .maybeSingle();

        if (error) {
            console.error('Error checking whitelist (normalized):', error);
        }

        // If not found, try with the full address (with 0x)
        let data = initialData;
        if (!data) {
            const { data: data2, error: error2 } = await supabase
                .from('whitelist')
                .select('*')
                .eq('wallet_address', address.toLowerCase())
                .maybeSingle();

            if (error2) {
                console.error('Error checking whitelist (full):', error2);
            }

            data = data2;
        }

        // For debugging
        console.log('Whitelist check result:', { address, normalizedAddress, found: !!data });

        return !!data;
    } catch (err) {
        console.error('Error in whitelist check:', err);
        return false;
    }
}

/**
 * Add an address to the whitelist
 * @param address Wallet address to add
 * @returns Promise<boolean> True if the operation was successful
 */
export const addToWhitelist = async (address: string): Promise<boolean> => {
    if (!address) return false;

    const normalizedAddress = normalizeAddress(address);

    try {
        // Check if address already exists to avoid duplicate errors
        const { data: existingEntry } = await supabase
            .from('whitelist')
            .select('id')
            .eq('wallet_address', normalizedAddress)
            .maybeSingle();

        if (existingEntry) {
            console.log('Address already whitelisted:', normalizedAddress);
            return true; // Already whitelisted
        }

        const { error } = await supabase
            .from('whitelist')
            .insert([
                {
                    wallet_address: normalizedAddress,
                    joined_at: new Date().toISOString()
                }
            ]);

        if (error) {
            console.error('Error adding to whitelist:', error);
            return false;
        }

        return true;
    } catch (err) {
        console.error('Error in add to whitelist:', err);
        return false;
    }
}

// Optional: Function to get all whitelisted addresses (for admin purposes)
export const getAllWhitelistedAddresses = async (): Promise<string[]> => {
    try {
        const { data, error } = await supabase
            .from('whitelist')
            .select('wallet_address')
            .order('joined_at', { ascending: false });

        if (error) {
            console.error('Error fetching whitelist:', error);
            return [];
        }

        return data.map(row => row.wallet_address);
    } catch (err) {
        console.error('Error in get all whitelist:', err);
        return [];
    }
}