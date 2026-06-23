import { BaseApi } from '../BaseApi';

export class TenantApi extends BaseApi {

    /**
     * POST /api/v1/tenants/save
     */
    async createTenant(tenantData: any) {
        return this.post('/api/v1/tenants/save', tenantData);
    }

    /**
     * GET /api/v1/tenants/{tenantId}
     */
    async getTenant(tenantId: string) {
        return this.get(`/api/v1/tenants/${tenantId}`);
    }

    /**
     * GET /api/v1/tenants
     */
    async getAllTenants(page: number = 0, size: number = 10) {
        return this.get('/api/v1/tenants', { page, size });
    }
}
