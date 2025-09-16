"use strict";
/**
 * Audio Permissions Module - SYS-002 Implementation
 * Exports for native audio permissions handling
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionsIPC = exports.audioPermissions = exports.PermissionStatus = exports.AudioPermissions = void 0;
var AudioPermissions_1 = require("./AudioPermissions");
Object.defineProperty(exports, "AudioPermissions", { enumerable: true, get: function () { return AudioPermissions_1.AudioPermissions; } });
Object.defineProperty(exports, "PermissionStatus", { enumerable: true, get: function () { return AudioPermissions_1.PermissionStatus; } });
Object.defineProperty(exports, "audioPermissions", { enumerable: true, get: function () { return AudioPermissions_1.audioPermissions; } });
var PermissionsIPC_1 = require("./PermissionsIPC");
Object.defineProperty(exports, "PermissionsIPC", { enumerable: true, get: function () { return PermissionsIPC_1.PermissionsIPC; } });
exports.default = { AudioPermissions, PermissionsIPC };
