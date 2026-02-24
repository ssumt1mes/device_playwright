/**
 * Device types and connection info for Suprema BioStar G-SDK
 * Based on device.proto and connect.proto
 */
export interface ConnectInfo {
    ipAddr: string;
    port: number;
    useSSL?: boolean;
}
export interface DeviceInfo {
    deviceId: number;
    type: number;
    connectionMode: ConnectionMode;
    ipAddr: string;
    port: number;
    status: ConnectionStatus;
    autoReconnect: boolean;
    useSSL: boolean;
}
export declare enum ConnectionMode {
    SERVER_TO_DEVICE = 0,
    DEVICE_TO_SERVER = 1
}
export declare enum ConnectionStatus {
    DISCONNECTED = 0,
    TCP_CONNECTED = 1,
    TLS_CONNECTED = 2,
    TCP_CANNOT_CONNECT = 256,
    TCP_NOT_ALLOWED = 257,
    TLS_CANNOT_CONNECT = 512,
    TLS_NOT_ALLOWED = 513
}
export interface StatusChange {
    deviceId: number;
    status: ConnectionStatus;
    timestamp: number;
}
export declare enum DeviceType {
    UNKNOWN = 0,
    BIOSTATION_2 = 16,
    BIOSTATION_A2 = 17,
    FACESTATION_2 = 18,
    BIOENTRY_W2 = 19,
    BIOSTATION_L2 = 20,
    BIOENTRY_P2 = 21,
    BIOENTRY_R2 = 22,
    BIOENTRY_W3 = 23,
    CORESTATION_40 = 32,
    CORESTATION_20 = 33,
    XSTATION_2 = 48,
    XSTATION_2_QR = 49,
    XSTATION_2_FP = 50,
    FACESTATION_F2 = 64,
    FACESTATION_F2_FP = 65,
    BIOSTATION_3 = 80
}
//# sourceMappingURL=devices.d.ts.map