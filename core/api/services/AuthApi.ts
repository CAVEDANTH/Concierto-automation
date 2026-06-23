import { BaseApi } from '../BaseApi';
import { APIRequestContext } from '@playwright/test';

export class AuthApi extends BaseApi {

    constructor(request: APIRequestContext) {
        // Use AUTH_API_URL from .env, fallback to hardcoded for backward compatibility
        super(request, process.env.AUTH_API_URL || 'https://qe.cmodernize.com');
    }

    /**
     * POST /modernize-auth/auth/login
     * Logs in a user.
     */
    async login(email: string, passwordHash: string, realm: string = 'modernize') {
        const payload = {
            email: email,
            pswd: passwordHash,
            realm: realm
        };

        const base = (this.baseUrl || '').replace(/\/$/, '');
        const headers = base
            ? { 'origin': base, 'referer': `${base}/login?realm=${realm}` }
            : { 'origin': 'https://qe.cmodernize.com', 'referer': `https://qe.cmodernize.com/login?realm=${realm}` };

        return this.post('/modernize-auth/auth/login', payload, headers);
    }
}
