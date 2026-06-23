import { BaseApi } from '../BaseApi';
import { APIRequestContext } from '@playwright/test';

export class ApplicationApi extends BaseApi {

    constructor(request: APIRequestContext) {
        // Use SCAN_ADMIN_URL from .env, fallback to hardcoded
        super(request, process.env.SCAN_ADMIN_URL || 'https://qe.cmodernize.com');
    }

    /**
     * POST /modernize-scan-admin/api/v1/applications/save
     * Saves an application with multipart/form-data
     */
    async saveApplication(applicationData: any, accessToken: string) {
        const formData = {
            applicationCreate: JSON.stringify(applicationData)
        };

        const headers = {
            'authorization': `Bearer ${accessToken}`,
            'origin': 'https://qe.cmodernize.com',
            'referer': 'https://qe.cmodernize.com/application/add'
        };

        // Note: Playwright's APIRequestContext handles multipart/form-data automatically
        // when you pass form data
        return this.request.post(`${this.baseUrl}/modernize-scan-admin/api/v1/applications/save`, {
            multipart: formData,
            headers: headers
        });
    }

    /**
     * POST /modernize-scan-admin/api/v1/databases/applications/{appId}/databases
     * Adds databases to an application
     */
    async addDatabases(appId: string, databaseData: any, accessToken: string) {
        const headers = {
            'authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'origin': 'https://qe.cmodernize.com',
            'referer': 'https://qe.cmodernize.com/application/add'
        };

        return this.post(
            `/modernize-scan-admin/api/v1/databases/applications/${appId}/databases`,
            databaseData,
            headers
        );
    }
}
