"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.codeByName = exports.loadEventCodeMap = exports.fullCode = exports.getEventDescription = exports.TestTracer = exports.DevicePlaywrightReporter = exports.DeviceStateTracker = exports.DashboardServer = exports.AuthService = exports.UserService = exports.DeviceService = exports.ConnectService = exports.EventService = exports.DeviceEventExpect = exports.expect = exports.matchesFilter = exports.EventMonitor = exports.Device = exports.DeviceContext = exports.DeviceBrowser = exports.DevicePlaywright = void 0;
// Core API
var DevicePlaywright_1 = require("./core/DevicePlaywright");
Object.defineProperty(exports, "DevicePlaywright", { enumerable: true, get: function () { return DevicePlaywright_1.DevicePlaywright; } });
var DeviceBrowser_1 = require("./core/DeviceBrowser");
Object.defineProperty(exports, "DeviceBrowser", { enumerable: true, get: function () { return DeviceBrowser_1.DeviceBrowser; } });
var DeviceContext_1 = require("./core/DeviceContext");
Object.defineProperty(exports, "DeviceContext", { enumerable: true, get: function () { return DeviceContext_1.DeviceContext; } });
var Device_1 = require("./core/Device");
Object.defineProperty(exports, "Device", { enumerable: true, get: function () { return Device_1.Device; } });
// Event monitoring
var EventMonitor_1 = require("./monitor/EventMonitor");
Object.defineProperty(exports, "EventMonitor", { enumerable: true, get: function () { return EventMonitor_1.EventMonitor; } });
var EventFilter_1 = require("./monitor/EventFilter");
Object.defineProperty(exports, "matchesFilter", { enumerable: true, get: function () { return EventFilter_1.matchesFilter; } });
// Assertions
var DeviceExpect_1 = require("./expect/DeviceExpect");
Object.defineProperty(exports, "expect", { enumerable: true, get: function () { return DeviceExpect_1.expect; } });
var matchers_1 = require("./expect/matchers");
Object.defineProperty(exports, "DeviceEventExpect", { enumerable: true, get: function () { return matchers_1.DeviceEventExpect; } });
// Services (for advanced/direct usage)
var EventService_1 = require("./services/EventService");
Object.defineProperty(exports, "EventService", { enumerable: true, get: function () { return EventService_1.EventService; } });
var ConnectService_1 = require("./services/ConnectService");
Object.defineProperty(exports, "ConnectService", { enumerable: true, get: function () { return ConnectService_1.ConnectService; } });
var DeviceService_1 = require("./services/DeviceService");
Object.defineProperty(exports, "DeviceService", { enumerable: true, get: function () { return DeviceService_1.DeviceService; } });
var UserService_1 = require("./services/UserService");
Object.defineProperty(exports, "UserService", { enumerable: true, get: function () { return UserService_1.UserService; } });
var AuthService_1 = require("./services/AuthService");
Object.defineProperty(exports, "AuthService", { enumerable: true, get: function () { return AuthService_1.AuthService; } });
// Types
__exportStar(require("./types/events"), exports);
__exportStar(require("./types/devices"), exports);
__exportStar(require("./types/config"), exports);
// Dashboard
var DashboardServer_1 = require("./dashboard/DashboardServer");
Object.defineProperty(exports, "DashboardServer", { enumerable: true, get: function () { return DashboardServer_1.DashboardServer; } });
var DeviceStateTracker_1 = require("./dashboard/DeviceStateTracker");
Object.defineProperty(exports, "DeviceStateTracker", { enumerable: true, get: function () { return DeviceStateTracker_1.DeviceStateTracker; } });
// Reporter / Trace
var DevicePlaywrightReporter_1 = require("./reporter/DevicePlaywrightReporter");
Object.defineProperty(exports, "DevicePlaywrightReporter", { enumerable: true, get: function () { return DevicePlaywrightReporter_1.DevicePlaywrightReporter; } });
var TestTracer_1 = require("./reporter/TestTracer");
Object.defineProperty(exports, "TestTracer", { enumerable: true, get: function () { return TestTracer_1.TestTracer; } });
__exportStar(require("./reporter/types"), exports);
// Utilities
var eventCodes_1 = require("./utils/eventCodes");
Object.defineProperty(exports, "getEventDescription", { enumerable: true, get: function () { return eventCodes_1.getEventDescription; } });
Object.defineProperty(exports, "fullCode", { enumerable: true, get: function () { return eventCodes_1.fullCode; } });
Object.defineProperty(exports, "loadEventCodeMap", { enumerable: true, get: function () { return eventCodes_1.loadEventCodeMap; } });
Object.defineProperty(exports, "codeByName", { enumerable: true, get: function () { return eventCodes_1.codeByName; } });
//# sourceMappingURL=index.js.map