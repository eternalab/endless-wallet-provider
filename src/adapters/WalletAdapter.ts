import {
    type AccountInfo,
    EndLessSDKEvent,
    type EndlessSignAndSubmitTransaction,
    type EndlessSignMessageInput,
    type EndlessSignMessageOutput,
    type NetworkInfo,
    type UserResponse
} from "../types";

export interface WalletAdapter {
    readonly name: string;
    isAvailable(): boolean;
    connect(): Promise<UserResponse<AccountInfo>>;
    disconnect(): Promise<void>;
    getAccount(): Promise<UserResponse<AccountInfo>>;
    getNetwork(): Promise<UserResponse<NetworkInfo>>;
    openWallet():void;
    signMessage(data: EndlessSignMessageInput): Promise<EndlessSignMessageOutput | UserResponse<EndlessSignMessageOutput>>;
    signAndSubmitTransaction(transaction: EndlessSignAndSubmitTransaction): Promise<UserResponse<{ hash: string }>>;
    on?(event: EndLessSDKEvent, callback: (data: any) => void): void;
    off?(event: EndLessSDKEvent, callback: (data: any) => void): void;
}
