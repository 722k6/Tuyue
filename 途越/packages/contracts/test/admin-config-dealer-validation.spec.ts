import { describe, expect, it } from 'vitest';
import {
  AppConfigType,
  validateAppConfig,
  validateDealer,
  type AppConfigInput,
  type DealerInput,
} from '../src/index';

function config(overrides: Partial<AppConfigInput> = {}): AppConfigInput {
  return {
    type: AppConfigType.COLOR,
    name: '曜石黑',
    priceCents: 0,
    sortOrder: 0,
    ...overrides,
  };
}

function dealer(overrides: Partial<DealerInput> = {}): DealerInput {
  return {
    name: '途越上海体验中心',
    city: '上海',
    brand: '途越',
    address: '上海市示例路 100 号',
    longitude: 121.4737,
    latitude: 31.2304,
    phone: '400-000-0001',
    businessHours: '09:00-18:00',
    ...overrides,
  };
}

describe('validateAppConfig (US-ADM-12)', () => {
  it('accepts a complete config', () => {
    expect(validateAppConfig(config())).toEqual([]);
  });

  it('rejects invalid type', () => {
    const errors = validateAppConfig(config({ type: 'wheel' as AppConfigType }));
    expect(errors.some((e) => e.field === 'type')).toBe(true);
  });

  it('rejects empty name', () => {
    const errors = validateAppConfig(config({ name: '' }));
    expect(errors.some((e) => e.field === 'name')).toBe(true);
  });

  it('rejects missing price', () => {
    const errors = validateAppConfig(config({ priceCents: undefined as unknown as number }));
    expect(errors.some((e) => e.field === 'priceCents')).toBe(true);
  });

  it('rejects negative price', () => {
    const errors = validateAppConfig(config({ priceCents: -1 }));
    expect(errors.some((e) => e.field === 'priceCents')).toBe(true);
  });
});

describe('validateDealer (US-ADM-40)', () => {
  it('accepts a complete dealer', () => {
    expect(validateDealer(dealer())).toEqual([]);
  });

  it('rejects empty name', () => {
    const errors = validateDealer(dealer({ name: '' }));
    expect(errors.some((e) => e.field === 'name')).toBe(true);
  });

  it('rejects empty city', () => {
    const errors = validateDealer(dealer({ city: '' }));
    expect(errors.some((e) => e.field === 'city')).toBe(true);
  });

  it('rejects empty brand', () => {
    const errors = validateDealer(dealer({ brand: '' }));
    expect(errors.some((e) => e.field === 'brand')).toBe(true);
  });

  it('rejects out-of-range longitude', () => {
    const errors = validateDealer(dealer({ longitude: 200 }));
    expect(errors.some((e) => e.field === 'longitude')).toBe(true);
  });

  it('rejects out-of-range latitude', () => {
    const errors = validateDealer(dealer({ latitude: 100 }));
    expect(errors.some((e) => e.field === 'latitude')).toBe(true);
  });

  it('accepts a dealer without coordinates (issue #75)', () => {
    expect(validateDealer(dealer({ longitude: null, latitude: null }))).toEqual([]);
  });

  it('rejects half-filled coordinates (issue #75)', () => {
    const onlyLongitude = validateDealer(dealer({ latitude: null }));
    expect(onlyLongitude.some((e) => e.field === 'coordinate')).toBe(true);

    const onlyLatitude = validateDealer(dealer({ longitude: null }));
    expect(onlyLatitude.some((e) => e.field === 'coordinate')).toBe(true);
  });

  it('rejects missing longitude field instead of treating it as empty', () => {
    const errors = validateDealer(dealer({ longitude: undefined as unknown as null }));
    expect(errors.some((e) => e.field === 'coordinate')).toBe(true);
  });
});
