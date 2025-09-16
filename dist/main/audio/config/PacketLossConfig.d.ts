/**
 * Packet Loss Detection Configuration Manager
 * Manages configuration for ENH-003 packet loss detection and recovery
 */
import { PacketLossRecoveryConfig, VoiceProfile } from '../PacketLossDetection';
export interface PacketLossConfigPreset {
    name: string;
    description: string;
    config: PacketLossRecoveryConfig;
}
export declare class PacketLossConfigManager {
    private config;
    private presets;
    constructor(initialConfig?: Partial<PacketLossRecoveryConfig>);
    /**
     * Initialize default configuration presets
     */
    private initializePresets;
    /**
     * Get current configuration
     */
    getConfig(): PacketLossRecoveryConfig;
    /**
     * Update configuration
     */
    updateConfig(newConfig: Partial<PacketLossRecoveryConfig>): void;
    /**
     * Load a preset configuration
     */
    loadPreset(presetName: string): boolean;
    /**
     * Get available presets
     */
    getPresets(): PacketLossConfigPreset[];
    /**
     * Get a specific preset
     */
    getPreset(presetName: string): PacketLossConfigPreset | null;
    /**
     * Save current configuration as a custom preset
     */
    saveAsPreset(name: string, description: string): void;
    /**
     * Delete a custom preset
     */
    deletePreset(presetName: string): boolean;
    /**
     * Validate configuration parameters
     */
    private validateConfig;
    /**
     * Get configuration optimized for specific use case
     */
    getOptimizedConfig(useCase: 'meeting' | 'gaming' | 'streaming' | 'recording'): PacketLossRecoveryConfig;
    /**
     * Auto-configure based on detected network conditions
     */
    autoConfigureForNetwork(networkQuality: 'excellent' | 'good' | 'fair' | 'poor'): void;
    /**
     * Export configuration to JSON
     */
    exportConfig(): string;
    /**
     * Import configuration from JSON
     */
    importConfig(jsonConfig: string): boolean;
    /**
     * Reset to default configuration
     */
    resetToDefaults(): void;
    /**
     * Get recommended settings based on system performance
     */
    getRecommendedSettings(cpuUsage: number, memoryUsage: number): Partial<PacketLossRecoveryConfig>;
    /**
     * Create voice profile from previous session data
     */
    createVoiceProfileFromHistory(audioHistory: Float32Array[]): VoiceProfile | null;
}
