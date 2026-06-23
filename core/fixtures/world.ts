// support/world.ts
import { World, IWorldOptions } from '@cucumber/cucumber';
import { BrowserContext, Page, APIRequestContext, request } from '@playwright/test';
import { AutoHealer } from '../ai/AutoHealer';
import { AIClientFactory, AIClient } from '../ai/AIClientFactory';
import { DataManager } from '../data/DataManager';
import { UserApi } from '../api/services/UserApi';
import { TenantApi } from '../api/services/TenantApi';
import { RoleApi } from '../api/services/RoleApi';
import { AuthApi } from '../api/services/AuthApi';
import { ApplicationApi } from '../api/services/ApplicationApi';

export class CustomWorld extends World {
    page!: Page;
    context!: BrowserContext;
    api!: APIRequestContext; // Playwright API Context
    autoHealer!: AutoHealer;
    aiClient!: AIClient | null;
    dataManager!: DataManager;

    // Shared state for E2E flows
    sharedData: Record<string, any> = {};

    // API Services
    userApi!: UserApi;
    tenantApi!: TenantApi;
    roleApi!: RoleApi;
    authApi!: AuthApi;
    applicationApi!: ApplicationApi;

    constructor(options: IWorldOptions) {
        super(options);
        // Use vertical-specific data path when running under a vertical project (migrate/manage/modernize)
        const baseDataPath = (options.parameters as Record<string, string> | undefined)?.baseDataPath;
        this.dataManager = new DataManager(baseDataPath);
    }

    async init(page: Page) {
        this.page = page;
        this.autoHealer = new AutoHealer(page);
        this.aiClient = AIClientFactory.getClient(); // Can be null if AI is disabled

        // Initialize API Context and Services
        this.api = page.context().request;
        this.userApi = new UserApi(this.api);
        this.tenantApi = new TenantApi(this.api);
        this.roleApi = new RoleApi(this.api);
        this.authApi = new AuthApi(this.api);
        this.applicationApi = new ApplicationApi(this.api);
    }
}


