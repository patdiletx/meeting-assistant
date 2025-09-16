/**
 * Dynamic Range Compression Configuration Manager
 * Manages configuration for ENH-005 dynamic range compression
 */
import { EventEmitter } from 'events';
import { DynamicRangeCompressionConfig } from '../types';
export interface ConfigPreset {
    name: string;
    description: string;
    config: DynamicRangeCompressionConfig;
}
export declare class DynamicRangeCompressionConfigManager extends EventEmitter {
    private config;
    private presets;
    constructor();
    /**
     * Initialize built-in presets
     */
    private initializePresets;
    /**
     * Get current configuration
     */
    getConfig(): DynamicRangeCompressionConfig;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<DynamicRangeCompressionConfig>): void;
    /**
     * Reset to default configuration
     */
    resetToDefaults(): void;
    /**
     * Load a preset by name
     */
    loadPreset(presetName: string): boolean;
    /**
     * Get available presets
     */
    getAvailablePresets(): ConfigPreset[];
    /**
     * Save current configuration as a custom preset
     */
    saveAsPreset(name: string, description: string): void;
    /**
     * Delete a custom preset
     */
    deletePreset(presetName: string): boolean;
    /**
     * Validate configuration values
     */
    private validateConfig;
    /**
     * Get configuration optimized for a specific use case
     */
    getOptimizedConfig(useCase: 'speech' | 'music' | 'streaming' | 'meeting'): DynamicRangeCompressionConfig;
    /**
     * Export configuration to JSON
     */
    exportConfig(): string;
    /**
     * Import configuration from JSON
     */
    importConfig(jsonData: string): boolean;
}
