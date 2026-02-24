/**
 * Configuration types for device-playwright
 */
export interface GatewayConfig {
    /** Gateway server IP address */
    ipAddr: string;
    /** Gateway RPC port (default: 4000) */
    port: number;
    /** Path to CA certificate for TLS (optional) */
    certPath?: string;
}
export interface MasterGatewayConfig extends GatewayConfig {
    /** Master gateway port (default: 4010) */
    masterPort?: number;
}
/** Top-level config: either gateway or masterGateway */
export interface DevicePlaywrightConfig {
    gateway?: GatewayConfig;
    masterGateway?: MasterGatewayConfig;
}
/** Connection info for a single Suprema device */
export interface DeviceConnectOptions {
    ipAddr: string;
    port?: number;
    useSSL?: boolean;
}
/** Options for waitForEvent */
export interface WaitForEventOptions {
    eventCode?: number;
    deviceId?: number;
    userId?: string;
    entityId?: number;
    timeout?: number;
}
//# sourceMappingURL=config.d.ts.map