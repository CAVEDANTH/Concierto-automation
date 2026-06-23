import { BaseApi } from '../BaseApi';

export class RoleApi extends BaseApi {

    /**
     * GET /api/v1/rbac/roles
     * Retrieves all roles.
     */
    async getAllRoles() {
        return this.get('/api/v1/rbac/roles');
    }

    /**
     * POST /api/v1/rbac/roles
     * Creates a new role.
     */
    async createRole(roleData: any) {
        return this.post('/api/v1/rbac/roles', roleData);
    }

    /**
     * GET /api/v1/rbac/roles/{roleId}
     * Retrieves a role by ID.
     */
    async getRoleById(roleId: number) {
        return this.get(`/api/v1/rbac/roles/${roleId}`);
    }

    /**
     * PUT /api/v1/rbac/roles/{roleId}
     * Updates an existing role.
     */
    async updateRole(roleId: number, roleData: any) {
        return this.put(`/api/v1/rbac/roles/${roleId}`, roleData);
    }

    /**
     * DELETE /api/v1/users/{userId}/roles/{roleId} (Example based on RBAC patterns)
     * NOTE: Swagger showed delete on assignment, waiting for full delete role endpoint context.
     * Assuming generic update for now, or soft delete via active status.
     */

    /**
     * POST /api/v1/rbac/roles/details
     * Get roles with details (Search/Filter).
     */
    async getRolesDetails(filter: any) {
        return this.post('/api/v1/rbac/roles/details', filter);
    }
}
