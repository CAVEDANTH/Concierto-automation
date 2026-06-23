import { BaseApi } from '../BaseApi';

export class UserApi extends BaseApi {

    /**
     * POST /api/v1/users/save
     * Creates a new user.
     */
    async createUser(userData: any) {
        return this.post('/api/v1/users/save', userData);
    }

    /**
     * GET /api/v1/users/{userId}
     */
    async getUserById(userId: string) {
        return this.get(`/api/v1/users/${userId}`);
    }

    /**
     * PUT /api/v1/users/{userId}
     */
    async updateUser(userId: string, updateData: any) {
        return this.put(`/api/v1/users/${userId}`, updateData);
    }

    /**
     * DELETE /api/v1/users/{userId}
     */
    async deleteUser(userId: string) {
        return this.delete(`/api/v1/users/${userId}`);
    }

    /**
     * POST /api/v1/users/details
     * Search/Filter users.
     */
    async getUsersDetails(filter: any) {
        return this.post('/api/v1/users/details', filter);
    }
}
