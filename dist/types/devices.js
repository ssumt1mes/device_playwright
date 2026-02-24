"use strict";
/**
 * Device types and connection info for Suprema BioStar G-SDK
 * Based on device.proto and connect.proto
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceType = exports.ConnectionStatus = exports.ConnectionMode = void 0;
var ConnectionMode;
(function (ConnectionMode) {
    ConnectionMode[ConnectionMode["SERVER_TO_DEVICE"] = 0] = "SERVER_TO_DEVICE";
    ConnectionMode[ConnectionMode["DEVICE_TO_SERVER"] = 1] = "DEVICE_TO_SERVER";
})(ConnectionMode || (exports.ConnectionMode = ConnectionMode = {}));
var ConnectionStatus;
(function (ConnectionStatus) {
    ConnectionStatus[ConnectionStatus["DISCONNECTED"] = 0] = "DISCONNECTED";
    ConnectionStatus[ConnectionStatus["TCP_CONNECTED"] = 1] = "TCP_CONNECTED";
    ConnectionStatus[ConnectionStatus["TLS_CONNECTED"] = 2] = "TLS_CONNECTED";
    ConnectionStatus[ConnectionStatus["TCP_CANNOT_CONNECT"] = 256] = "TCP_CANNOT_CONNECT";
    ConnectionStatus[ConnectionStatus["TCP_NOT_ALLOWED"] = 257] = "TCP_NOT_ALLOWED";
    ConnectionStatus[ConnectionStatus["TLS_CANNOT_CONNECT"] = 512] = "TLS_CANNOT_CONNECT";
    ConnectionStatus[ConnectionStatus["TLS_NOT_ALLOWED"] = 513] = "TLS_NOT_ALLOWED";
})(ConnectionStatus || (exports.ConnectionStatus = ConnectionStatus = {}));
// Device type enum values (from device.proto)
var DeviceType;
(function (DeviceType) {
    DeviceType[DeviceType["UNKNOWN"] = 0] = "UNKNOWN";
    DeviceType[DeviceType["BIOSTATION_2"] = 16] = "BIOSTATION_2";
    DeviceType[DeviceType["BIOSTATION_A2"] = 17] = "BIOSTATION_A2";
    DeviceType[DeviceType["FACESTATION_2"] = 18] = "FACESTATION_2";
    DeviceType[DeviceType["BIOENTRY_W2"] = 19] = "BIOENTRY_W2";
    DeviceType[DeviceType["BIOSTATION_L2"] = 20] = "BIOSTATION_L2";
    DeviceType[DeviceType["BIOENTRY_P2"] = 21] = "BIOENTRY_P2";
    DeviceType[DeviceType["BIOENTRY_R2"] = 22] = "BIOENTRY_R2";
    DeviceType[DeviceType["BIOENTRY_W3"] = 23] = "BIOENTRY_W3";
    DeviceType[DeviceType["CORESTATION_40"] = 32] = "CORESTATION_40";
    DeviceType[DeviceType["CORESTATION_20"] = 33] = "CORESTATION_20";
    DeviceType[DeviceType["XSTATION_2"] = 48] = "XSTATION_2";
    DeviceType[DeviceType["XSTATION_2_QR"] = 49] = "XSTATION_2_QR";
    DeviceType[DeviceType["XSTATION_2_FP"] = 50] = "XSTATION_2_FP";
    DeviceType[DeviceType["FACESTATION_F2"] = 64] = "FACESTATION_F2";
    DeviceType[DeviceType["FACESTATION_F2_FP"] = 65] = "FACESTATION_F2_FP";
    DeviceType[DeviceType["BIOSTATION_3"] = 80] = "BIOSTATION_3";
})(DeviceType || (exports.DeviceType = DeviceType = {}));
//# sourceMappingURL=devices.js.map