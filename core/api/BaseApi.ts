import { APIRequestContext, APIResponse } from '@playwright/test';

export class BaseApi {
    protected request: APIRequestContext;
    protected baseUrl: string;

    constructor(request: APIRequestContext, baseUrl?: string) {
        this.request = request;
        this.baseUrl = baseUrl || process.env.BASE_URL || '';
    }

    /**
     * Standard GET request with query params
     */
    protected async get(endpoint: string, params?: { [key: string]: string | number | boolean }) {
        return this.request.get(`${this.baseUrl}${endpoint}`, { params });
    }

    /**
     * Standard POST request
     */
    protected async post(endpoint: string, data: any, headers?: Record<string, string>) {
        return this.request.post(`${this.baseUrl}${endpoint}`, {
            data,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        });
    }

    protected async put(endpoint: string, data: any) {
        return this.request.put(`${this.baseUrl}${endpoint}`, {
            data,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    protected async delete(endpoint: string) {
        return this.request.delete(`${this.baseUrl}${endpoint}`);
    }
}
