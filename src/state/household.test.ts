import { describe, expect, test } from 'bun:test';
import { COOLBLUE_CONTRACTS } from '../calc/coolblue.fixture';
import { EXAMPLE, readProfile, writeProfile, type Profile } from './household';

const [first, dynamic] = [COOLBLUE_CONTRACTS[0]!, COOLBLUE_CONTRACTS[3]!].map((contract) => ({ ...contract, id: `own-${contract.id}` })) as [
    (typeof COOLBLUE_CONTRACTS)[number],
    (typeof COOLBLUE_CONTRACTS)[number]
];

const PROFILE: Profile = {
    ...EXAMPLE,
    household: {
        ...EXAMPLE.household,
        months: [{ month: 'dec', days: 20, normal: 185, low: 187, feedIn: 7, gas: 17 }],
        current: { contract: first, endsOn: '2027-02-17' },
        offers: [dynamic]
    }
};

const withHousehold = (values: object): string => writeProfile({ ...PROFILE, household: { ...PROFILE.household, ...values } });

describe('readProfile', () => {
    test('reads back what was written', () => {
        expect(readProfile(writeProfile(PROFILE))).toEqual(PROFILE);
    });

    test.each([
        ['no JSON', 'x'],
        ['another file', '{"app":"other"}'],
        ['an unknown grid operator', withHousehold({ operator: 'toString' })],
        ['a month with too many days', withHousehold({ months: [{ month: 'feb', days: 31, normal: 1, low: 1, feedIn: 1, gas: 1 }] })],
        ['a contract without rates', withHousehold({ offers: [{ ...first, power: { kind: 'fixed' } }] })],
        ['a contract with a link', withHousehold({ offers: [{ ...first, source: { ...first.source, url: 'javascript:alert(1)' } }] })]
    ])('refuses %s', (_, text) => {
        expect(readProfile(text)).toBeNull();
    });
});
