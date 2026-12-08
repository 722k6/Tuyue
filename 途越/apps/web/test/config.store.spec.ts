import type { AppConfigItem } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { sumSelectedPrice } from '../src/features/config/config.store';

function item(id: string, priceCents: number): AppConfigItem {
  return {
    id,
    type: 'package',
    name: id,
    priceCents,
    sortOrder: 0,
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
}

const items = [item('a', 800_000), item('b', 1_500_000), item('c', 0)];

describe('sumSelectedPrice', () => {
  it('累加选中项价格（单位：分）', () => {
    expect(sumSelectedPrice(items, ['a', 'b'])).toBe(2_300_000);
  });

  it('取消勾选后回滚到剩余项之和', () => {
    expect(sumSelectedPrice(items, ['a', 'b'])).toBe(2_300_000);
    expect(sumSelectedPrice(items, ['a'])).toBe(800_000);
  });

  it('忽略不存在的 / 重复的 id', () => {
    expect(sumSelectedPrice(items, ['a', 'a', 'ghost'])).toBe(800_000);
  });

  it('未选任何项时为 0', () => {
    expect(sumSelectedPrice(items, [])).toBe(0);
  });
});
