/**
 * ============================================================================
 * ENVIRONMENT VARIABLE LOADER - MULTI-VERTICAL SUPPORT
 * ============================================================================
 * 
 * This module handles loading environment variables from:
 * 1. Root .env file (shared configuration)
 * 2. Vertical-specific .env files (overrides)
 * 3. System environment variables (CI/CD overrides)
 * 
 * Priority: System ENV > Vertical .env > Root .env
 * 
 * @module lib/env/EnvLoader
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

export class EnvLoader {
    private static loaded = false;

    /**
     * Loads environment variables from root and vertical-specific .env files
     * 
     * @param verticalName - Optional vertical name (migrate, manage, modernize)
     *                       If provided, loads vertical-specific .env file
     * @param envName - Optional environment name (smbpp, amp, etc.)
     *                  If provided, loads environment-specific .env file (.env.{envName})
     *                  Priority: .env.{envName} > .env
     * 
     * @example
     * // Load root .env only
     * EnvLoader.load();
     * 
     * // Load root .env + migrate/.env
     * EnvLoader.load('migrate');
     * 
     * // Load root .env + migrate/.env.smbpp (if exists, else migrate/.env)
     * EnvLoader.load('migrate', 'smbpp');
     */
    private static verticalsLoaded = new Set<string>();

    static load(verticalName?: string, envName?: string): void {
        const projectRoot = path.resolve(__dirname, '../..');

        // Step 1: Load root .env file (shared configuration) - only once
        if (!this.loaded) {
            const rootEnvPath = path.join(projectRoot, '.env');
            if (fs.existsSync(rootEnvPath)) {
                dotenv.config({ path: rootEnvPath });
                console.log(`[EnvLoader] Loaded root .env from: ${rootEnvPath}`);
            } else {
                console.warn(`[EnvLoader] Root .env file not found at: ${rootEnvPath}`);
            }
            this.loaded = true;
        }

        // Step 2: Load vertical-specific .env file (overrides) - track per vertical+env combination
        if (verticalName) {
            const verticalKey = envName ? `${verticalName}.${envName}` : verticalName;
            
            // Skip if this vertical+env combination already loaded
            if (this.verticalsLoaded.has(verticalKey)) {
                return;
            }
            
            // Try environment-specific .env file first (e.g., .env.ssp, .env.staging).
            // Flattened layout: env files live at the repo root. We still check the
            // legacy verticals/<vertical>/ path as a fallback for backward compatibility.
            if (envName) {
                const envSpecificCandidates = [
                    path.join(projectRoot, `.env.${envName}`),
                    path.join(projectRoot, 'verticals', verticalName, `.env.${envName}`),
                ];
                const envSpecificPath = envSpecificCandidates.find((p) => fs.existsSync(p));
                if (envSpecificPath) {
                    dotenv.config({ path: envSpecificPath, override: true });
                    console.log(`[EnvLoader] Loaded environment-specific .env from: ${envSpecificPath}`);
                    this.verticalsLoaded.add(verticalKey);
                    return; // Environment-specific file loaded, done
                } else {
                    console.log(`[EnvLoader] Environment-specific .env not found (tried: ${envSpecificCandidates.join(', ')}), trying default .env`);
                }
            }

            // Fallback to default vertical .env file (legacy layout)
            const verticalEnvPath = path.join(projectRoot, 'verticals', verticalName, '.env');
            if (fs.existsSync(verticalEnvPath)) {
                // Use override: true to allow vertical .env to override root .env
                dotenv.config({ path: verticalEnvPath, override: true });
                console.log(`[EnvLoader] Loaded vertical .env from: ${verticalEnvPath}`);
                this.verticalsLoaded.add(verticalKey);
            } else {
                console.log(`[EnvLoader] Vertical .env not found at: ${verticalEnvPath} (using root .env only)`);
                this.verticalsLoaded.add(verticalKey); // Mark as loaded even if file doesn't exist
            }
        }

        // System environment variables always take precedence (already in process.env)
        // No need to load them explicitly
    }

    /**
     * Gets a value from environment variables with fallback
     * 
     * @param key - Environment variable key
     * @param defaultValue - Default value if not found
     * @returns Environment variable value or default
     * 
     * @example
     * const baseUrl = EnvLoader.get('MIGRATE_BASE_URL', 'https://default.com');
     */
    static get(key: string, defaultValue?: string): string | undefined {
        return process.env[key] || defaultValue;
    }

    /**
     * Gets a required environment variable (throws if missing)
     * 
     * @param key - Environment variable key
     * @param errorMessage - Custom error message
     * @returns Environment variable value
     * @throws Error if variable is not set
     * 
     * @example
     * const apiKey = EnvLoader.require('GEMINI_API_KEY', 'GEMINI_API_KEY is required');
     */
    static require(key: string, errorMessage?: string): string {
        const value = process.env[key];
        if (!value) {
            throw new Error(errorMessage || `Required environment variable '${key}' is not set`);
        }
        return value;
    }
}

// Auto-load root .env on module import
EnvLoader.load();

