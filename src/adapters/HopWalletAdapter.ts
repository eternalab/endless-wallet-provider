import {
    type AccountInfo,
    EndLessSDKEvent,
    type EndlessSignAndSubmitTransaction,
    type EndlessSignMessageInput,
    type EndlessSignMessageOutput,
    type NetworkInfo,
    type UserResponse,
} from "../types";
import type {WalletAdapter} from "./WalletAdapter";

// Define the Endless wallet interface (browser extension)
interface EndlessWallet {
    connect(): Promise<UserResponse<AccountInfo>>;

    disconnect(): Promise<void>;

    isConnected(data: string): Promise<boolean>;

    getAccount(): Promise<UserResponse<AccountInfo>>;

    getNetwork(): Promise<UserResponse<NetworkInfo>>;

    signAndSubmitTransaction(data: EndlessSignAndSubmitTransaction): Promise<UserResponse<{ hash: string }>>;

    signMessage(data: EndlessSignMessageInput): Promise<EndlessSignMessageOutput>;

    on(event: EndLessSDKEvent, callback: Function): void;

    off(event: EndLessSDKEvent, callback: Function): void;
}

declare global {
    interface Window {
        endless?: EndlessWallet;
    }
}

export const HOP_WALLET_NAME = "HopWallet";

export class HopWalletAdapter implements WalletAdapter {
    readonly name = HOP_WALLET_NAME;

    isAvailable(): boolean {
        return typeof window?.endless !== 'undefined';
    }

    async connect(): Promise<UserResponse<AccountInfo>> {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        return await window.endless.connect();
    }

    async disconnect(): Promise<void> {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        return await window.endless.disconnect();
    }

    async getAccount(): Promise<UserResponse<AccountInfo>> {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        return await window.endless.getAccount();
    }

    openWallet() {
        console.warn("not implement....")
    }

    async getNetwork(): Promise<UserResponse<NetworkInfo>> {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        return await window.endless.getNetwork();
    }

    async signMessage(data: EndlessSignMessageInput): Promise<EndlessSignMessageOutput> {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        return await window.endless.signMessage(data);
    }

    async signAndSubmitTransaction(transaction: EndlessSignAndSubmitTransaction): Promise<UserResponse<{
        hash: string
    }>> {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        return await window.endless.signAndSubmitTransaction(transaction);
    }

    on(event: EndLessSDKEvent, callback: (data: any) => void): void {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        window.endless.on(event, callback);
    }

    off(event: EndLessSDKEvent, callback: (data: any) => void): void {
        if (!window.endless) {
            throw new Error('Hop wallet is not installed');
        }
        window.endless.off(event, callback);
    }
}
