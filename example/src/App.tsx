import { useState } from 'react';
import {
  useEndlessWallet,
  HOP_WALLET_NAME,
  OFFICIAL_WALLET_NAME,
} from '@eternalab/endless-wallet-provider';

function App() {
  const {
    selectedWallet,
    isAvailable,
    isConnected,
    isConnecting,
    account,
    network,
    error,
    connect,
    disconnect,
    selectWallet,
    signMessage,
    signAndSubmitTransaction,
    openWallet,
  } = useEndlessWallet();

  const [messageToSign, setMessageToSign] = useState('Hello Endless!');
  const [signResult, setSignResult] = useState<string | null>(null);
  const [txResult, setTxResult] = useState<string | null>(null);

  const handleSelectWallet = async (walletName: string) => {
    setSignResult(null);
    setTxResult(null);
    await selectWallet(walletName);
  };

  const handleConnect = async () => {
    const success = await connect();
    if (success) {
      setSignResult(null);
      setTxResult(null);
    }
  };

  const handleDisconnect = async () => {
    await disconnect();
    setSignResult(null);
    setTxResult(null);
  };

  const handleSignMessage = async () => {
    setSignResult(null);
    const result = await signMessage(messageToSign);
    if (result) {
      setSignResult(JSON.stringify(result, null, 2));
    }
  };

  const handleSignAndSubmitTransaction = async () => {
    setTxResult(null);
    const result = await signAndSubmitTransaction({
      payload: {
        function: '0x1::endless_account::transfer',
        functionArguments: [account?.account ?? '', 100],
      },
    });
    if (result) {
      setTxResult(JSON.stringify(result, null, 2));
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Endless Wallet Provider Example</h1>

      {/* Status Bar */}
      <div style={styles.statusBar}>
        <StatusDot active={!!selectedWallet} label={`Wallet: ${selectedWallet ?? 'None'}`} />
        <StatusDot active={isAvailable} label={isAvailable ? 'Available' : 'Unavailable'} />
        <StatusDot active={isConnected} label={isConnected ? 'Connected' : 'Disconnected'} />
        {isConnecting && <span style={styles.connecting}>Connecting...</span>}
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {/* Wallet Selection */}
      <Section title="1. Select Wallet">
        <div style={styles.buttonGroup}>
          <button
            style={{
              ...styles.button,
              ...(selectedWallet === HOP_WALLET_NAME ? styles.buttonActive : {}),
            }}
            onClick={() => handleSelectWallet(HOP_WALLET_NAME)}
          >
            Hop Wallet (Extension)
          </button>
          <button
            style={{
              ...styles.button,
              ...(selectedWallet === OFFICIAL_WALLET_NAME ? styles.buttonActive : {}),
            }}
            onClick={() => handleSelectWallet(OFFICIAL_WALLET_NAME)}
          >
            Official Wallet (SDK)
          </button>
        </div>
      </Section>

      {/* Connect / Disconnect */}
      <Section title="2. Connect">
        <div style={styles.buttonGroup}>
          {!isConnected ? (
            <button
              style={styles.buttonPrimary}
              onClick={handleConnect}
              disabled={!selectedWallet || isConnecting}
            >
              {isConnecting ? 'Connecting...' : 'Connect'}
            </button>
          ) : (
            <>
              <button style={styles.buttonDanger} onClick={handleDisconnect}>
                Disconnect
              </button>
              {selectedWallet === OFFICIAL_WALLET_NAME && (
                <button style={styles.buttonPrimary} onClick={openWallet}>
                  Open Wallet
                </button>
              )}
            </>
          )}
        </div>
      </Section>

      {/* Account & Network Info */}
      {isConnected && account && (
        <>
          <Section title="Account Info">
            <InfoRow label="Address" value={account.address} />
            <InfoRow label="Auth Key" value={account.authKey} />
            {account.ansName && <InfoRow label="ANS Name" value={account.ansName} />}
          </Section>

          <Section title="Network Info">
            {network ? (
              <>
                <InfoRow label="Name" value={String(network.name)} />
                <InfoRow label="Chain ID" value={String(network.chainId)} />
                <InfoRow label="URL" value={network.url} />
              </>
            ) : (
              <p style={styles.muted}>No network info</p>
            )}
          </Section>

          {/* Sign Message */}
          <Section title="3. Sign Message">
            <div style={styles.inputGroup}>
              <input
                style={styles.input}
                value={messageToSign}
                onChange={(e) => setMessageToSign(e.target.value)}
                placeholder="Enter message to sign"
              />
              <button style={styles.buttonPrimary} onClick={handleSignMessage}>
                Sign
              </button>
            </div>
            {signResult && <pre style={styles.pre}>{signResult}</pre>}
          </Section>

          {/* Sign & Submit Transaction */}
          <Section title="4. Sign & Submit Transaction">
            <p style={styles.muted}>
              Sends a test transfer of 100 units to your own address.
            </p>
            <button style={styles.buttonPrimary} onClick={handleSignAndSubmitTransaction}>
              Sign & Submit
            </button>
            {txResult && <pre style={styles.pre}>{txResult}</pre>}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={styles.section}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      {children}
    </div>
  );
}

function StatusDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span style={styles.statusItem}>
      <span
        style={{
          ...styles.dot,
          backgroundColor: active ? '#22c55e' : '#94a3b8',
        }}
      />
      {label}
    </span>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.infoRow}>
      <span style={styles.infoLabel}>{label}</span>
      <span style={styles.infoValue}>{value}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 640,
    margin: '0 auto',
    padding: '40px 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#1e293b',
  },
  title: {
    fontSize: 24,
    fontWeight: 700,
    marginBottom: 24,
  },
  statusBar: {
    display: 'flex',
    gap: 16,
    alignItems: 'center',
    flexWrap: 'wrap',
    padding: '12px 16px',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginBottom: 24,
    border: '1px solid #e2e8f0',
  },
  statusItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 14,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    display: 'inline-block',
  },
  connecting: {
    fontSize: 14,
    color: '#f59e0b',
    fontWeight: 500,
  },
  error: {
    padding: '10px 14px',
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 16,
    border: '1px solid #fecaca',
  },
  section: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: 12,
    color: '#334155',
  },
  buttonGroup: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  button: {
    padding: '8px 16px',
    borderRadius: 6,
    border: '1px solid #d1d5db',
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    transition: 'all 0.15s',
  },
  buttonActive: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
    color: '#2563eb',
    fontWeight: 500,
  },
  buttonPrimary: {
    padding: '8px 16px',
    borderRadius: 6,
    border: 'none',
    backgroundColor: '#3b82f6',
    color: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 500,
  },
  buttonDanger: {
    padding: '8px 16px',
    borderRadius: 6,
    border: 'none',
    backgroundColor: '#ef4444',
    color: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 500,
  },
  inputGroup: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: 6,
    border: '1px solid #d1d5db',
    fontSize: 14,
    outline: 'none',
  },
  infoRow: {
    display: 'flex',
    padding: '6px 0',
    borderBottom: '1px solid #f1f5f9',
    fontSize: 14,
    gap: 8,
  },
  infoLabel: {
    fontWeight: 500,
    color: '#64748b',
    minWidth: 80,
    flexShrink: 0,
  },
  infoValue: {
    color: '#1e293b',
    wordBreak: 'break-all' as const,
  },
  muted: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 8,
  },
  pre: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    fontSize: 12,
    overflow: 'auto',
    maxHeight: 200,
    border: '1px solid #e2e8f0',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
  },
};

export default App;
