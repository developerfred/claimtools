/* eslint-disable   */
'use client'

import React, { useState, useEffect } from 'react';
import {
  Loader2,
  CheckCircle,
  XCircle,
  ExternalLink,
  Wallet,
  Copy,
  ArrowRight,
  ShoppingCart,
  AlertCircle
} from 'lucide-react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { createClient } from '@supabase/supabase-js';
import { createAppKit } from '@reown/appkit/react';
import { mainnet, base } from '@reown/appkit/networks';
import { wagmiAdapter, projectId } from '@/config';


const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);


const modal = createAppKit({
  adapters: [wagmiAdapter],
  projectId,
  networks: [mainnet, base],
  defaultNetwork: base
});

const WhitelistPage = () => {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connectAsync } = useConnect();

  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  // Check if user is already whitelisted when wallet connects
  useEffect(() => {
    if (address) {
      checkWhitelistStatus();
    }
  }, [address]);

  const checkWhitelistStatus = async () => {
    if (!address) return;

    try {
      const { data, error } = await supabase
        .from('whitelist')
        .select('*')
        .eq('wallet_address', address.toLowerCase())
        .single();

      if (data) {
        setSubmitted(true);
      }
    } catch (error) {
      console.error('Error checking whitelist status:', error);
    }
  };

  const handleConnect = async () => {
    try {
      await modal.open();
    } catch (error) {
      console.error('Error connecting wallet:', error);
    }
  };

  const handleDisconnect = () => {
    disconnect();
  };

  const submitToWhitelist = async () => {
    if (!address) return;

    setSubmitLoading(true);
    setSubmitError(false);

    try {
      // Insert the wallet address into Supabase
      const { error } = await supabase
        .from('whitelist')
        .insert([
          { wallet_address: address.toLowerCase(), joined_at: new Date().toISOString() }
        ]);

      if (error) {
        throw error;
      }

      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting to whitelist:', error);
      setSubmitError(true);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText('0x3F333b7329E5A6BfA505f65f7FB33e08019Ff1aD');
    // Could add a toast notification here
  };

  // Background noise texture effect
  const NoiseTexture = () => (
    <div className="fixed inset-0 opacity-30 pointer-events-none -z-10">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJhIiB4PSIwIiB5PSIwIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii43NSIgc3RpdGNoVGlsZXM9InN0aXRjaCIgdHlwZT0iZnJhY3RhbE5vaXNlIi8+PC9maWx0ZXI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbGxlci1vcGFjaXR5PSIwLjA1IiBmaWx0ZXI9InVybCgjYSkiLz48L3N2Zz4=')]"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      <NoiseTexture />

      {/* Accent color blurs */}
      <div className="fixed left-1/4 top-0 w-96 h-96 rounded-full bg-fuchsia-600 opacity-20 blur-3xl -translate-y-1/2"></div>
      <div className="fixed right-1/4 bottom-0 w-96 h-96 rounded-full bg-violet-600 opacity-20 blur-3xl translate-y-1/2"></div>

      {/* Header */}
      <header className="py-6 px-4 relative z-10">
        <div className="container mx-auto">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <h1 className="text-3xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-500 to-violet-600">
                claim<span className="text-white">Tools</span>
              </h1>
            </div>

            {isConnected && address ? (
              <div className="flex items-center gap-3">
                <div className="px-3 py-1 border border-white/20 rounded backdrop-blur-sm bg-black/20 flex items-center gap-2">
                  <div className="w-2 h-2 bg-fuchsia-500 rounded-full animate-pulse"></div>
                  <span className="text-gray-300 text-sm font-mono">
                    {address.substring(0, 6)}...{address.substring(address.length - 4)}
                  </span>
                  <button
                    className="text-gray-400 hover:text-white transition-colors"
                    onClick={() => navigator.clipboard.writeText(address)}
                  >
                    <Copy size={14} />
                  </button>
                </div>
                <button
                  onClick={handleDisconnect}
                  className="px-3 py-1 text-sm rounded backdrop-blur-sm bg-black/30 border border-white/20 text-white hover:bg-white/10 transition-colors"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnect}
                className="px-4 py-2 rounded text-white font-medium relative overflow-hidden group"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90 transition-opacity"></span>
                <span className="relative flex items-center gap-2">
                  <Wallet className="h-4 w-4" />
                  Connect Wallet
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-24 pt-8 relative z-10">
        <div className="max-w-2xl mx-auto relative">
          {/* Decorative elements */}
          <div className="absolute -left-20 top-1/3 w-40 h-1 bg-fuchsia-500 -rotate-45 hidden md:block"></div>
          <div className="absolute -right-20 top-2/3 w-40 h-1 bg-violet-500 rotate-45 hidden md:block"></div>

          <h2 className="text-6xl md:text-7xl font-black tracking-tight mb-8 text-center">
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-500 to-violet-600">JOIN</span>
            <span className="block">WHITELIST</span>
          </h2>

          <p className="text-gray-400 mb-10 text-center max-w-md mx-auto">
            Get early access to ClaimTools and be the first to manage your Clanker rewards with our revolutionary platform.
          </p>

          {!isConnected ? (
            <div className="flex flex-col items-center">
              <button
                onClick={handleConnect}
                className="px-8 py-4 rounded text-white font-bold text-lg relative overflow-hidden group"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90 transition-opacity"></span>
                <span className="relative flex items-center gap-2">
                  <Wallet className="h-5 w-5" />
                  Connect Wallet
                </span>
              </button>
            </div>
          ) : (
            <div className="border border-white/10 backdrop-blur-sm bg-black/30 rounded-lg overflow-hidden mb-8">
              {submitted ? (
                <div className="p-8 flex flex-col items-center">
                  <div className="w-16 h-16 bg-gradient-to-r from-fuchsia-500/20 to-violet-500/20 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle size={32} className="text-fuchsia-500" />
                  </div>
                    <h3 className="text-2xl font-bold mb-2">You&apos;re on the list!</h3>
                  <p className="text-gray-400 text-center mb-6">
                    Your wallet has been added to the ClaimTools whitelist. We&apos;ll notify you when early access is available.
                  </p>
                  <a
                    href={`https://www.clanker.world/clanker/0x3F333b7329E5A6BfA505f65f7FB33e08019Ff1aD`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 rounded text-white font-bold relative overflow-hidden group w-full text-center"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90 transition-opacity"></span>
                    <span className="relative flex items-center justify-center gap-2">
                      <ShoppingCart className="h-5 w-5" />
                      Buy $CLAIM Token
                    </span>
                  </a>
                </div>
              ) : (
                <>
                  <div className="p-6 border-b border-white/10">
                    <h3 className="text-xl font-bold mb-1">Join ClaimTools Whitelist</h3>
                    <p className="text-gray-400 text-sm">
                      Add your wallet to our whitelist to get early access and special benefits
                    </p>
                  </div>

                  {submitError && (
                    <div className="p-4 flex items-start gap-3 border-b border-white/10 bg-red-950/20">
                      <XCircle className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-red-300">
                          There was an error submitting your wallet. Please try again.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="p-4 flex items-start gap-3 border-b border-white/10 bg-gradient-to-r from-fuchsia-950/30 to-violet-950/30">
                    <AlertCircle className="h-5 w-5 text-fuchsia-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-300">
                        We&apos;ll use your connected wallet address to grant you access to ClaimTools when it launches.
                      </p>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-400 mb-2">Connected Wallet</label>
                      <div className="flex border border-white/20 rounded bg-black/30 overflow-hidden">
                        <div className="bg-white/5 px-3 py-2 border-r border-white/20 text-fuchsia-400">
                          <Wallet size={20} />
                        </div>
                        <input
                          type="text"
                          className="bg-transparent w-full px-3 py-2 text-white outline-none"
                          value={address}
                          disabled
                        />
                      </div>
                    </div>

                    <div className="flex flex-col space-y-4">
                      <button
                        onClick={submitToWhitelist}
                        disabled={submitLoading}
                        className="px-4 py-3 rounded text-white font-bold relative overflow-hidden group"
                      >
                        <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90 transition-opacity"></span>
                        <span className="relative flex items-center justify-center gap-2">
                          {submitLoading ? (
                            <>
                              <Loader2 className="h-5 w-5 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            <>
                              Join Whitelist
                              <ArrowRight className="h-5 w-5" />
                            </>
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Token Info Card */}
          <div className="border border-white/10 backdrop-blur-sm bg-black/30 rounded-lg overflow-hidden">
            <div className="p-6 border-b border-white/10">
              <h3 className="text-xl font-bold mb-1">$CLAIM Token</h3>
              <p className="text-gray-400 text-sm">
                Hold $CLAIM tokens to get premium features and governance rights
              </p>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-500 flex items-center justify-center font-bold text-black text-lg mr-3">
                    CT
                  </div>
                  <div>
                    <h4 className="font-bold">CLAIM Token</h4>
                    <a
                      href={`https://www.clanker.world/clanker/0x3F333b7329E5A6BfA505f65f7FB33e08019Ff1aD`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-violet-400 hover:opacity-80 font-mono text-xs"
                    >
                      0x3F333b7...9Ff1aD
                      <ExternalLink className="ml-1 h-3 w-3 text-fuchsia-400" />
                    </a>
                  </div>
                </div>
                <button
                  onClick={handleCopyAddress}
                  className="p-2 rounded hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                >
                  <Copy size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="border border-white/10 rounded p-3">
                  <div className="text-sm text-gray-400 mb-1">Network</div>
                  <div className="font-bold">BASE Chain</div>
                </div>
                <div className="border border-white/10 rounded p-3">
                  <div className="text-sm text-gray-400 mb-1">Created with</div>
                  <div className="font-bold">Clanker</div>
                </div>
              </div>

              <div className="space-y-4">
                <a
                  href={`https://www.clanker.world/clanker/0x3F333b7329E5A6BfA505f65f7FB33e08019Ff1aD`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-4 py-3 rounded text-white font-bold relative overflow-hidden group text-center"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-fuchsia-600 to-violet-600 group-hover:opacity-90 transition-opacity"></span>
                  <span className="relative flex items-center justify-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Buy $CLAIM Token
                  </span>
                </a>

                <a
                  href="https://twitter.com/intent/tweet?text=I%20just%20joined%20the%20%24CLAIM%20whitelist%20to%20get%20early%20access%20to%20%40claimTools%20-%20the%20ultimate%20solution%20for%20Clanker%20rewards%20management!%20Join%20now%20at%20claimtools.xyz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-4 py-3 rounded text-center border border-white/20 text-white hover:bg-white/5 transition-colors"
                >
                  Share on Twitter
                </a>
                <a href="https://warpcast.com/~/compose?text=I%20just%20joined%20the%20%24CLAIM%20whitelist%20to%20get%20early%20access%20to%20%40claimTools%20-%20the%20ultimate%20solution%20for%20Clanker%20rewards%20management!%20Join%20now%20at%20claimtools.xyz"
                target="_blank"
                rel="noopener noreferrer"
                  className="block px-4 py-3 rounded text-center border border-white/20 text-white hover:bg-white/5 transition-colors"
>
                Share on Warpcast
              </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-6 border-t border-white/10 relative z-10">
        <div className="container mx-auto px-4">
          <div className="text-center text-xs text-gray-500">
            <p>© 2025 claimTools — Powered by Neynair API  | Clanker Contracts </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WhitelistPage;