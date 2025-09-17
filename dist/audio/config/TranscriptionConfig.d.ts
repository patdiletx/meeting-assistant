/**
 * Transcription Configuration Manager
 * Manages persistent settings for the Whisper transcription service
 */
import { TranscriptionConfig } from '../types';
export declare class TranscriptionConfigManager {
    private static readonly CONFIG_KEY;
    private config;
    private listeners;
    constructor();
    /**
     * Get current transcription configuration
     */
    getConfig(): TranscriptionConfig;
    /**
     * Update transcription configuration
     */
    updateConfig(updates: Partial<TranscriptionConfig>): void;
    /**
     * Reset configuration to defaults
     */
    resetToDefaults(): void;
    /**
     * Add a configuration change listener
     */
    addListener(listener: (config: TranscriptionConfig) => void): void;
    /**
     * Remove a configuration change listener
     */
    removeListener(listener: (config: TranscriptionConfig) => void): void;
    /**
     * Get available model options
     */
    getAvailableModels(): Array<{
        value: string;
        label: string;
        size: string;
    }>;
    /**
     * Get supported languages
     */
    getSupportedLanguages(): Array<{
        value: string;
        label: string;
    }>;
    /**
     * Get model performance characteristics
     */
    getModelPerformance(model: string): {
        speed: number;
        quality: number;
        memory: number;
    };
    /**
     * Load configuration from storage
     */
    private loadConfig;
    /**
     * Save configuration to storage
     */
    private saveConfig;
    /**
     * Get default configuration
     */
    private getDefaultConfig;
    /**
     * Validate configuration values
     */
    private validateConfig;
    /**
     * Check if configuration has changed
     */
    private hasConfigChanged;
    /**
     * Notify all listeners of configuration changes
     */
    private notifyListeners;
    /**
     * Get recommended settings for different use cases
     */
    getPresets(): Record<string, {
        name: string;
        config: Partial<TranscriptionConfig>;
        description: string;
    }>;
    /**
     * Apply a preset configuration
     */
    applyPreset(presetName: string): void;
}
