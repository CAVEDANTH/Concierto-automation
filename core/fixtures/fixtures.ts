import * as path from 'path';
import { test as base, createBdd } from 'playwright-bdd';
import { CustomWorld } from './world';

export const test = base.extend<{ world: CustomWorld }>({
    world: async ({ page, request }, use) => {
        const projectName = process.env.PROJECT || 'migrate';
        const projectRoot = path.resolve(__dirname, '../..');
        // Flattened layout: data lives at <root>/data (DataManager appends '/data' to baseDataPath).
        // The legacy layout used verticals/<project>/data.
        const baseDataPath = projectName && ['migrate', 'manage', 'modernize'].includes(projectName)
            ? projectRoot
            : undefined;
        const world = new CustomWorld({
            attach: async () => { },
            log: console.log,
            link: (_url: string) => { },
            parameters: { baseDataPath }
        });
        await world.init(page);
        await use(world);
    }
});

export const { Given, When, Then } = createBdd(test, { worldFixture: 'world' });
