import { type ReactNode } from 'react';
import React, { createContext, useCallback, useEffect, useState } from 'react';
import {
    type AccountInfo,
    type CoinInfo,
    EndLessSDKEvent,
    type EndlessSignAndSubmitTransaction,
    type EndlessSignMessageInput,
    type EndlessSignMessageOutput,
    type NetworkInfo,
    type UserResponse,
    UserResponseStatus,
    type WalletProviderConfig
} from "../types";
import type { WalletAdapter } from "../adapters/WalletAdapter";
import { HopWalletAdapter, HOP_WALLET_NAME } from "../adapters/HopWalletAdapter";
import { OfficialWalletAdapter, OFFICIAL_WALLET_NAME } from "../adapters/OfficialWalletAdapter";

const DEFAULT_STORAGE_KEY = "EndlessWallet_CurrentSelect";

// Context type definition
export interface WalletContextType {
    // State
    selectedWallet: string | null;
    isAvailable: boolean;
    isConnected: boolean;
    isConnecting: boolean;
    account: AccountInfo | null;
    network: NetworkInfo | null;
    userCoins: CoinInfo[] | null;
    error: string | null;

    // Actions
    connect: () => Promise<boolean>;
    disconnect: () => Promise<void>;
    signMessage: (message: string) => Promise<EndlessSignMessageOutput | null>;
    signAndSubmitTransaction: (transaction: EndlessSignAndSubmitTransaction) => Promise<UserResponse<{ hash: string }> | null>;
    selectWallet: (walletName: string) => Promise<void>;
    refreshAccount: () => Promise<void>;

    // Extensibility
    getAdapter: () => WalletAdapter | null;
}

// Create Context
export const WalletContext = createContext<WalletContextType | undefined>(undefined);

const getStorageKey = (key?: string) => key ?? DEFAULT_STORAGE_KEY;

const queryStoredWallet = (storageKey: string): string | null => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(storageKey);
};

const setStoredWallet = (storageKey: string, walletName: string) => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(storageKey, walletName);
};

const clearStoredWallet = (storageKey: string) => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(storageKey);
};

// Create Adapter factory function
const createWalletAdapter = (walletType: string | null): WalletAdapter | null => {
    if (walletType === HOP_WALLET_NAME) {
        return new HopWalletAdapter();
    } else if (walletType === OFFICIAL_WALLET_NAME) {
        return new OfficialWalletAdapter();
    }
    return null;
};

interface WalletProviderProps {
    children: ReactNode;
    config?: WalletProviderConfig;
    onAccountChange?: (account: AccountInfo | null) => void;
    onNetworkChange?: (network: NetworkInfo | null) => void;
    onConnect?: (account: AccountInfo) => void;
    onDisconnect?: () => void;
    onError?: (error: string) => void;
}

// Provider component
export const WalletProvider: React.FC<WalletProviderProps> = ({
    children,
    config,
    onAccountChange,
    onNetworkChange,
    onConnect,
    onDisconnect,
    onError
}) => {
    const storageKey = getStorageKey(config?.storageKey);

    const [isAvailable, setIsAvailable] = useState<boolean>(false);
    const [isConnected, setIsConnected] = useState<boolean>(false);
    const [userCoins, setUserCoins] = useState<CoinInfo[] | null>(null);
    const [isConnecting, setIsConnecting] = useState<boolean>(false);
    const [account, setAccount] = useState<AccountInfo | null>(null);
    const [network, setNetwork] = useState<NetworkInfo | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
    const [walletAdapter, setWalletAdapter] = useState<WalletAdapter | null>(null);

    const handleError = useCallback((message: string) => {
        setError(message);
        onError?.(message);
    }, [onError]);

    // Fetch account and network information
    const fetchAccountAndNetwork = useCallback(async () => {
        if (!walletAdapter) return;
        try {
            // Get network info
            const networkResponse = await walletAdapter.getNetwork();
            if (networkResponse && networkResponse.status === UserResponseStatus.APPROVED) {
                setNetwork(networkResponse.args);
                onNetworkChange?.(networkResponse.args);

                // Get account info
                const accountResponse = await walletAdapter.getAccount();
                if (accountResponse && accountResponse.status === UserResponseStatus.APPROVED) {
                    setAccount(accountResponse.args);
                    onAccountChange?.(accountResponse.args);
                    setIsConnected(true);
                }
            }
        } catch (err) {
            console.error('Error fetching account or network:', err);
            handleError('Failed to fetch account or network information');
        }
    }, [walletAdapter, onNetworkChange, onAccountChange, handleError]);

    // Initialize Adapter
    useEffect(() => {
        const storedWallet = queryStoredWallet(storageKey);
        setSelectedWallet(storedWallet);
        const adapter = createWalletAdapter(storedWallet);
        setWalletAdapter(adapter);

        if (adapter) {
            const available = adapter.isAvailable();
            setIsAvailable(available);
            if (available && config?.autoConnect !== false) {
                void fetchAccountAndNetwork();
            } else if (storedWallet === HOP_WALLET_NAME) {
                // Hop Wallet needs to wait for initialization
                const handleWalletInitialized = () => {
                    setIsAvailable(true);
                    if (config?.autoConnect !== false) {
                        void fetchAccountAndNetwork();
                    }
                };

                window.addEventListener('endless#initialized', handleWalletInitialized);

                let retryCount = 0;
                const maxRetries = 10;
                const checkInterval = setInterval(() => {
                    retryCount++;
                    if (adapter.isAvailable()) {
                        clearInterval(checkInterval);
                        setIsAvailable(true);
                        if (config?.autoConnect !== false) {
                            void fetchAccountAndNetwork();
                        }
                    } else if (retryCount >= maxRetries) {
                        clearInterval(checkInterval);
                    }
                }, 500);

                return () => {
                    window.removeEventListener('endless#initialized', handleWalletInitialized);
                    clearInterval(checkInterval);
                };
            }
        }
    }, []);

    useEffect(() => {
        if (isAvailable && config?.autoConnect !== false) {
            fetchAccountAndNetwork();
        }
    }, [isAvailable]);

    // Connect to the wallet
    const connect = useCallback(async () => {
        if (!walletAdapter) {
            handleError('Wallet adapter not initialized');
            return false;
        }

        if (!isAvailable) {
            handleError('Wallet is not installed');
            return false;
        }

        if (isConnected) {
            return true;
        }

        setIsConnecting(true);
        setError(null);

        try {
            const response = await walletAdapter.connect();

            if (response && response.status === UserResponseStatus.APPROVED) {
                setIsConnected(true);
                setAccount(response.args);
                onConnect?.(response.args);
                await fetchAccountAndNetwork();
                return true;
            } else {
                handleError('Connection was rejected');
                return false;
            }
        } catch (err: any) {
            console.error('Connection failed:', err);
            handleError(err.message || 'Failed to connect to wallet');
            return false;
        } finally {
            setIsConnecting(false);
        }
    }, [walletAdapter, isAvailable, isConnected, fetchAccountAndNetwork, handleError, onConnect]);

    // Disconnect from the wallet
    const disconnect = useCallback(async () => {
        if (!walletAdapter || !isAvailable || !isConnected) return;

        try {
            await walletAdapter.disconnect();
            setIsConnected(false);
            setAccount(null);
            setNetwork(null);
            setUserCoins(null);
            setSelectedWallet(null);
            setWalletAdapter(null);
            clearStoredWallet(storageKey);
            onAccountChange?.(null);
            onNetworkChange?.(null);
            onDisconnect?.();
        } catch (err: any) {
            console.error('Disconnect failed:', err);
            handleError(err.message || 'Failed to disconnect from wallet');
        }
    }, [walletAdapter, isAvailable, isConnected, storageKey, onAccountChange, onNetworkChange, onDisconnect, handleError]);

    // Sign a message
    const signMessage = useCallback(async (message: string) => {
        if (!walletAdapter || !isAvailable || !isConnected || !account) {
            handleError('Wallet not connected');
            return null;
        }

        const signData: EndlessSignMessageInput = {
            message,
            nonce: Date.now().toString(),
            address: account.address,
            application: "",
            chainId: network?.chainId || 220
        };

        try {
            const result = await walletAdapter.signMessage(signData);
            // HopWalletAdapter returns EndlessSignMessageOutput
            // OfficialWalletAdapter returns UserResponse<EndlessSignMessageOutput>
            if ('status' in result && result.status === UserResponseStatus.APPROVED) {
                return result.args;
            }
            return result as EndlessSignMessageOutput;
        } catch (err: any) {
            console.error('Error signing message:', err);
            handleError(err.message || 'Failed to sign message');
            return null;
        }
    }, [walletAdapter, isAvailable, isConnected, account, network, handleError]);

    // Sign and submit a transaction
    const signAndSubmitTransaction = useCallback(async (transaction: EndlessSignAndSubmitTransaction) => {
        if (!walletAdapter || !isAvailable || !isConnected) {
            handleError('Wallet not connected');
            return null;
        }

        try {
            return await walletAdapter.signAndSubmitTransaction(transaction);
        } catch (err: any) {
            console.error('Error signing transaction:', err);
            handleError(err.message || 'Failed to sign and submit transaction');
            return null;
        }
    }, [walletAdapter, isAvailable, isConnected, handleError]);

    // Select wallet
    const selectWalletHandler = useCallback(async (walletName: string) => {
        if (walletName !== HOP_WALLET_NAME && walletName !== OFFICIAL_WALLET_NAME) return;

        // Save to localStorage
        setStoredWallet(storageKey, walletName);
        // Update state
        setSelectedWallet(walletName);

        // Create new adapter
        const adapter = createWalletAdapter(walletName);
        setWalletAdapter(adapter);

        if (adapter) {
            const available = adapter.isAvailable();
            setIsAvailable(available);

            if (available && config?.autoConnect !== false) {
                void fetchAccountAndNetwork();
            }
        }
    }, [fetchAccountAndNetwork, storageKey, config?.autoConnect]);

    // Set up event listeners for HopWallet
    useEffect(() => {
        if (!isAvailable || selectedWallet !== HOP_WALLET_NAME || !walletAdapter) return;

        const handleAccountChanged = (newAccount: AccountInfo) => {
            setAccount(newAccount);
            onAccountChange?.(newAccount);
        };

        const handleNetworkChanged = (newNetwork: NetworkInfo) => {
            setNetwork(newNetwork);
            onNetworkChange?.(newNetwork);
        };

        const handleDisconnect = () => {
            setIsConnected(false);
            setAccount(null);
            setNetwork(null);
            setUserCoins(null);
            onAccountChange?.(null);
            onNetworkChange?.(null);
            onDisconnect?.();
        };

        // Register event listeners
        walletAdapter.on?.(EndLessSDKEvent.ACCOUNT_CHANGE, handleAccountChanged);
        walletAdapter.on?.(EndLessSDKEvent.NETWORK_CHANGE, handleNetworkChanged);
        walletAdapter.on?.(EndLessSDKEvent.DISCONNECT, handleDisconnect);

        // Clean up event listeners
        return () => {
            walletAdapter.off?.(EndLessSDKEvent.ACCOUNT_CHANGE, handleAccountChanged);
            walletAdapter.off?.(EndLessSDKEvent.NETWORK_CHANGE, handleNetworkChanged);
            walletAdapter.off?.(EndLessSDKEvent.DISCONNECT, handleDisconnect);
        };
    }, [isAvailable, selectedWallet, walletAdapter, onAccountChange, onNetworkChange, onDisconnect]);

    const getAdapter = useCallback(() => walletAdapter, [walletAdapter]);

    const value: WalletContextType = {
        selectedWallet,
        isAvailable,
        isConnected,
        isConnecting,
        account,
        network,
        userCoins,
        error,
        connect,
        disconnect,
        signMessage,
        signAndSubmitTransaction,
        selectWallet: selectWalletHandler,
        refreshAccount: fetchAccountAndNetwork,
        getAdapter,
    };

    return (
        <WalletContext.Provider value={value}>
            {children}
        </WalletContext.Provider>
    );
};
