import type {WalletAdapter} from "./WalletAdapter";
import {
    type AccountInfo,
    EndLessSDKEvent,
    type EndlessSignAndSubmitTransaction,
    type EndlessSignMessageInput,
    type EndlessSignMessageOutput,
    type NetworkInfo,
    type UserResponse,
    UserResponseStatus,
    type WalletAdapterConfig
} from "../types";
import {EndlessJsSdk} from "@endlesslab/endless-web3-sdk";
import {AccountAddress, Network} from "@endlesslab/endless-ts-sdk";

export const OFFICIAL_WALLET_NAME = "OfficialWallet";

export class OfficialWalletAdapter implements WalletAdapter {
    readonly name = OFFICIAL_WALLET_NAME;
    private sdk: EndlessJsSdk;

    constructor(config?: WalletAdapterConfig) {
        this.sdk = new EndlessJsSdk({
            network: config?.network ?? Network.MAINNET,
            colorMode: config?.colorMode ?? 'light'
        });
    }

    isAvailable(): boolean {
        return this.sdk !== null;
    }

    async connect(): Promise<UserResponse<AccountInfo>> {
        const resp = await this.sdk.connect();
        if (resp.status === UserResponseStatus.APPROVED) {
            const acc = AccountAddress.fromBs58String(resp.args.account);
            return {
                status: UserResponseStatus.APPROVED,
                args: {
                    account: acc,
                    address: resp.args.authKey,
                    authKey: resp.args.authKey,
                }
            };
        }
        return resp as UserResponse<AccountInfo>;
    }

    async disconnect(): Promise<void> {
        await this.sdk.disconnect();
    }

    openWallet() {
        this.sdk.open();
    }

    async getAccount(): Promise<UserResponse<AccountInfo>> {
        const resp = await this.sdk.getAccount();
        if (resp.status === UserResponseStatus.APPROVED) {
            const acc = AccountAddress.fromString(resp.args.account);
            return {
                status: UserResponseStatus.APPROVED,
                args: {
                    account: acc,
                    address: resp.args.authKey,
                    authKey: resp.args.authKey,
                }
            };
        }
        return resp as UserResponse<AccountInfo>;
    }

    async getNetwork(): Promise<UserResponse<NetworkInfo>> {
        const networkResp = await this.sdk.getNetwork();
        if (networkResp.status === UserResponseStatus.APPROVED) {
            return {
                status: UserResponseStatus.APPROVED,
                args: {
                    name: networkResp.args.name,
                    chainId: networkResp.args.chainId,
                    url: networkResp.args.url ?? ''
                }
            };
        }
        return networkResp as UserResponse<NetworkInfo>;
    }

    async signMessage(data: EndlessSignMessageInput): Promise<UserResponse<EndlessSignMessageOutput>> {
        return await this.sdk.signMessage({
            message: data.message,
            nonce: data.nonce ?? Date.now().toString()
        });
    }

    async signAndSubmitTransaction(transaction: EndlessSignAndSubmitTransaction): Promise<UserResponse<{
        hash: string
    }>> {
        return await this.sdk.signAndSubmitTransaction(transaction);
    }

    on?(event: EndLessSDKEvent, callback: (data: any) => void): void {
        this.sdk.on(event, callback);
    }

    off?(event: EndLessSDKEvent, callback: (data: any) => void): void {
        this.sdk.off(event, callback);
    }
}
