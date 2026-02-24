// Core API
export { DevicePlaywright } from './core/DevicePlaywright';
export { DeviceBrowser } from './core/DeviceBrowser';
export { DeviceContext } from './core/DeviceContext';
export { Device } from './core/Device';

// Event monitoring
export { EventMonitor } from './monitor/EventMonitor';
export { matchesFilter } from './monitor/EventFilter';

// Assertions
export { expect } from './expect/DeviceExpect';
export { DeviceEventExpect } from './expect/matchers';

// Services (for advanced/direct usage)
export { EventService } from './services/EventService';
export { ConnectService } from './services/ConnectService';
export { DeviceService } from './services/DeviceService';
export { UserService } from './services/UserService';
export { AuthService } from './services/AuthService';

// Types
export * from './types/events';
export * from './types/devices';
export * from './types/config';

// Dashboard
export { DashboardServer } from './dashboard/DashboardServer';
export { DeviceStateTracker } from './dashboard/DeviceStateTracker';

// Reporter / Trace
export { DevicePlaywrightReporter } from './reporter/DevicePlaywrightReporter';
export { TestTracer } from './reporter/TestTracer';
export * from './reporter/types';

// Utilities
export { getEventDescription, fullCode, loadEventCodeMap, codeByName } from './utils/eventCodes';
