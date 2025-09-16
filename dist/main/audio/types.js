"use strict";
/**
 * Audio device and processing type definitions
 * Based on AUDIO_PROCESSING.md specifications
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AudioProblem = void 0;
var AudioProblem;
(function (AudioProblem) {
    AudioProblem["MUTED_MICROPHONE"] = "muted_mic";
    AudioProblem["LOW_VOLUME"] = "low_volume";
    AudioProblem["CLIPPING"] = "clipping";
    AudioProblem["EXCESSIVE_NOISE"] = "excessive_noise";
    AudioProblem["PACKET_LOSS"] = "packet_loss";
    AudioProblem["ECHO_DETECTED"] = "echo";
    AudioProblem["DISTORTION"] = "distortion";
    AudioProblem["DEVICE_DISCONNECTED"] = "device_disconnected";
})(AudioProblem || (exports.AudioProblem = AudioProblem = {}));
