import { faker } from '@faker-js/faker';
import * as fs from 'fs';
import * as path from 'path';

export class DataManager {
    private staticDataPath: string;
    private requestsPath: string;
    private runtimePath: string;
    private users: any;

    constructor(baseDataPath?: string) {
        // If base path provided (for vertical-specific data), use it
        // Otherwise, use default core/data paths
        if (baseDataPath) {
            this.staticDataPath = path.join(baseDataPath, 'data');
            this.requestsPath = path.join(baseDataPath, 'data', 'requests');
            this.runtimePath = path.join(baseDataPath, 'data', 'runtime');
        } else {
            // Default to core/data structure (for shared data)
            this.staticDataPath = path.join(__dirname, 'static');
            this.requestsPath = path.join(__dirname, 'requests');
            this.runtimePath = path.join(__dirname, 'runtime');
        }
    }

    /**
     * Saves data to a JSON file in the runtime directory.
     * Useful for passing tokens/Ids between test runs.
     */
    saveRuntimeData(filename: string, data: any) {
        const filePath = path.join(this.runtimePath, `${filename}.json`);
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        console.log(`[DataManager] Saved runtime data to: ${filename}.json`);
    }

    /**
     * Retrieves runtime data.
     */
    getRuntimeData(filename: string) {
        const filePath = path.join(this.runtimePath, `${filename}.json`);
        if (fs.existsSync(filePath)) {
            return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        }
        return null;
    }

    /**
     * Loads a JSON file from the static data directory.
     * Searches in vertical-specific data folders first, then falls back to core/data.
     */
    loadStaticData(filename: string): any {
        // First, try the configured static data path
        let filePath = path.join(this.staticDataPath, filename);
        if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, 'utf-8');
            return JSON.parse(raw);
        }
        
        // If not found, search in vertical data directories
        const projectRoot = path.resolve(__dirname, '../..');
        const verticals = ['migrate', 'manage', 'modernize'];
        
        for (const vertical of verticals) {
            const verticalDataPath = path.join(projectRoot, 'verticals', vertical, 'data', filename);
            if (fs.existsSync(verticalDataPath)) {
                const raw = fs.readFileSync(verticalDataPath, 'utf-8');
                return JSON.parse(raw);
            }
        }
        
        throw new Error(`Static data file not found: ${filename}. Searched in: ${this.staticDataPath} and vertical data directories.`);
    }

    getUser(role: string) {
        return this.users[role];
    }

    /**
     * Loads a specific API request template by name (filename without .json).
     * Checks vertical/core requests path first, then falls back to lib/data/requests.
     */
    getApiRequest(requestName: string) {
        const filePath = path.join(this.requestsPath, `${requestName}.json`);
        if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, 'utf-8');
            return JSON.parse(raw);
        }
        // Fallback: shared request templates in lib/data/requests
        const projectRoot = path.resolve(__dirname, '../..');
        const libRequestPath = path.join(projectRoot, 'lib', 'data', 'requests', `${requestName}.json`);
        if (fs.existsSync(libRequestPath)) {
            const raw = fs.readFileSync(libRequestPath, 'utf-8');
            return JSON.parse(raw);
        }
        console.warn(`API Request file not found: ${requestName}.json`);
        return null;
    }

    /**
     * Generates a random user object.
     */
    generateUser() {
        return {
            firstName: faker.person.firstName(),
            lastName: faker.person.lastName(),
            email: faker.internet.email(),
            password: faker.internet.password(),
            uuid: faker.string.uuid()
        };
    }

    /**
     * Generates a random address.
     */
    generateAddress() {
        return {
            street: faker.location.streetAddress(),
            city: faker.location.city(),
            zip: faker.location.zipCode(),
            country: faker.location.country()
        };
    }
}
