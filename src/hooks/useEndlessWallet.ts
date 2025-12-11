import { useContext } from 'react';
import { WalletContext, type WalletContextType } from '../contexts/WalletContext';

// Re-export wallet names for convenience
export { HOP_WALLET_NAME, OFFICIAL_WALLET_NAME } from '../adapters';

// Hook for interacting with the Endless wallet via Context
export const useEndlessWallet = (): WalletContextType => {
    const context = useContext(WalletContext);

    if (!context) {
        throw new Error('useEndlessWallet must be used within a WalletProvider');
    }

    return context;
};

export default useEndlessWallet;
