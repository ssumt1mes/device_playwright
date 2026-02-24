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

export enum ConnectionMode {
  SERVER_TO_DEVICE = 0,
  DEVICE_TO_SERVER = 1,
}

export enum ConnectionStatus {
  DISCONNECTED = 0x00,
  TCP_CONNECTED = 0x01,
  TLS_CONNECTED = 0x02,
  TCP_CANNOT_CONNECT = 0x100,
  TCP_NOT_ALLOWED = 0x101,
  TLS_CANNOT_CONNECT = 0x200,
  TLS_NOT_ALLOWED = 0x201,
}

export interface StatusChange {
  deviceId: number;
  status: ConnectionStatus;
  timestamp: number;
}

// Device type enum values (from device.proto)
export enum DeviceType {
  UNKNOWN = 0,
  BIOSTATION_2 = 0x10,
  BIOSTATION_A2 = 0x11,
  FACESTATION_2 = 0x12,
  BIOENTRY_W2 = 0x13,
  BIOSTATION_L2 = 0x14,
  BIOENTRY_P2 = 0x15,
  BIOENTRY_R2 = 0x16,
  BIOENTRY_W3 = 0x17,
  CORESTATION_40 = 0x20,
  CORESTATION_20 = 0x21,
  XSTATION_2 = 0x30,
  XSTATION_2_QR = 0x31,
  XSTATION_2_FP = 0x32,
  FACESTATION_F2 = 0x40,
  FACESTATION_F2_FP = 0x41,
  BIOSTATION_3 = 0x50,
}
