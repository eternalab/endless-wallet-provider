import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { WalletProvider } from '@eternalab/endless-wallet-provider';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WalletProvider
      config={{ autoConnect: true }}
      onConnect={(account) => console.log('[WalletProvider] connected:', account)}
      onDisconnect={() => console.log('[WalletProvider] disconnected')}
      onAccountChange={(account) => console.log('[WalletProvider] account changed:', account?.address)}
      onNetworkChange={(network) => console.log('[WalletProvider] network changed:', network?.name)}
      onError={(error) => console.error('[WalletProvider] error:', error)}
    >
      <App />
    </WalletProvider>
  </StrictMode>,
);
