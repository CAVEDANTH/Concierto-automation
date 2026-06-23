import fs from 'fs';
import path from 'path';
import https from 'https';
import dotenv from 'dotenv';
dotenv.config();

const SWAGGER_URL = process.env.SWAGGER_URL || 'https://dev.cmodernize.com/modernize-admin/v3/api-docs';
const OUTPUT_PATH = path.resolve(__dirname, '../specifications/modernize_swagger.json');

console.log(`[Sync] Fetching Swagger definition from: ${SWAGGER_URL}`);

https.get(SWAGGER_URL, (res) => {
    let data = '';

    // A chunk of data has been received.
    res.on('data', (chunk) => {
        data += chunk;
    });

    // The whole response has been received.
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            const dir = path.dirname(OUTPUT_PATH);

            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            fs.writeFileSync(OUTPUT_PATH, JSON.stringify(json, null, 2));
            console.log(`[Sync] Successfully saved Swagger definition to: ${OUTPUT_PATH}`);
            console.log(`[Sync] Total Endpoints: ${Object.keys(json.paths).length}`);

            // Optional: Extract Schemas / Types (Future Enhancement)
            console.log(`[Sync] Total Schemas: ${Object.keys(json.components?.schemas || {}).length}`);

        } catch (e) {
            console.error('[Sync] Error parsing JSON response:', e);
            process.exit(1);
        }
    });

}).on("error", (err) => {
    console.error("[Sync] Error: " + err.message);
    process.exit(1);
});
