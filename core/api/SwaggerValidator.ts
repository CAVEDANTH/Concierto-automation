import Ajv from 'ajv';
import * as fs from 'fs';
import * as path from 'path';
 
export class SwaggerValidator {
    private ajv: Ajv;
    private swaggerDoc: any; // Local swagger definition
    private schema: any;
 
    constructor(swaggerFilePath: string) {
        this.ajv = new Ajv({ allErrors: true, strict: false }); // strict: false to be lenient with openAPI formats
        this.loadSchema(swaggerFilePath);
    }
 
    private loadSchema(filePath: string) {
        if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, 'utf-8');
            this.schema = JSON.parse(raw);
            this.swaggerDoc = this.schema;
        } else {
            console.warn(`Swagger file not found at ${filePath}. Validation will be disabled.`);
        }
    }
 
    /**
     * Validates a response body against a named schema in `components.schemas` (OpenAPI 3).
     * Used by BDD steps that reference a schema name directly.
     */
    public validate(schemaName: string, body: any): { valid: boolean; errors?: any[] } {
        if (!this.swaggerDoc?.components?.schemas?.[schemaName]) {
            console.warn(`[SwaggerValidator] No components.schemas.${schemaName} in spec. Skipping validation.`);
            return { valid: true };
        }
 
        const schema = this.swaggerDoc.components.schemas[schemaName];
        const validate = this.ajv.compile({
            ...schema,
            components: this.swaggerDoc.components,
        });
 
        const valid = validate(body);
        return {
            valid: !!valid,
            errors: validate.errors || undefined,
        };
    }
 
    /**
     * Validates a response object against a schema definition name.
     * Validates an API response body against the schema defined for that endpoint.
     */
    public validateResponse(method: string, path: string, statusCode: number, body: any): { valid: boolean; errors?: any[] } {
        if (!this.swaggerDoc) {
            return { valid: true }; // Skip if no docs
        }
 
        // Find matching path (simple exact match for now, could be improved for path params)
        // Basic Path Param matching: /users/123 -> /users/{userId}
        const matchedPath = this.findMatchingPath(path);
 
        if (!matchedPath) {
            console.warn(`[SwaggerValidator] No matching path found in Swagger for: ${path}`);
            return { valid: true }; // Allow unknown paths
        }
 
        const operation = this.swaggerDoc.paths[matchedPath]?.[method.toLowerCase()];
        if (!operation) {
            console.warn(`[SwaggerValidator] Method ${method} not defined for path ${matchedPath}`);
            return { valid: true };
        }
 
        const schema = operation.responses[statusCode.toString()]?.content?.['application/json']?.schema;
 
        if (!schema) {
            // No schema defined for this status code? Pass.
            return { valid: true };
        }
 
        // Compile schema on the fly or pre-compile (better performance)
        // For simplicity, we compile on the fly here using the full doc references
        const validate = this.ajv.compile({
            ...schema,
            components: this.swaggerDoc.components // Include components for $ref resolution
        });
 
        const valid = validate(body);
        return {
            valid: !!valid,
            errors: validate.errors || undefined
        };
    }
 
    private findMatchingPath(requestPath: string): string | undefined {
        const paths = Object.keys(this.swaggerDoc.paths);
 
        // 1. Exact match
        if (paths.includes(requestPath)) return requestPath;
 
        // 2. Regex Match for Path Params (e.g., /users/123 -> /users/{userId})
        for (const p of paths) {
            const regexPath = p.replace(/\{[^}]+\}/g, '[^/]+');
            const regex = new RegExp(`^${regexPath}$`);
            if (regex.test(requestPath)) {
                return p;
            }
        }
        return undefined;
    }
}