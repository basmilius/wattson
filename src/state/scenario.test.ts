import { describe, expect, test } from 'bun:test';
import { migrate } from './scenario';

describe('migrate', () => {
    test('drops the usage that came with the page', () => {
        const migrated = migrate({ profile: 'measured', bought: 4048, feedIn: 3528, gas: 323, battery: 8 }, 4);

        expect(migrated.usage).toBeUndefined();
        expect(migrated.battery).toBe(8);
    });

    test('keeps the usage a visitor had set', () => {
        const migrated = migrate({ profile: 'measured', bought: 2500, feedIn: 0, gas: 900 }, 4);

        expect(migrated).toMatchObject({ usage: { bought: 2500, feedIn: 0, gas: 900 }, example: false });
    });
});
