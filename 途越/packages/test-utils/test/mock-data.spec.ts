import { PublishStatus } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { mockActivities, mockAdminUsers, mockCars, mockDealers } from '../src/index';

describe('central mock data', () => {
  it('keeps stable IDs and required coverage', () => {
    // 原有稳定 ID 保持（向后兼容），新增车型 ID 全局唯一（US-DATA-01 扩充后共 14 台）
    expect(mockCars.map((car) => car.id)).toEqual(
      expect.arrayContaining([
        'ty-suv-001',
        'ty-ev-001',
        'ty-hybrid-001',
        'ty-mpv-001',
        'ty-legacy-001',
      ]),
    );
    expect(new Set(mockCars.map((car) => car.id)).size).toBe(mockCars.length);
    expect(new Set(mockCars.map((car) => car.energyType)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(mockCars.map((car) => car.bodyStyle))).toEqual(new Set(['suv', 'sedan', 'mpv']));
    expect(mockCars.every((car) => (car.aliases?.length ?? 0) > 0)).toBe(true);
    expect(mockCars.every((car) => (car.popularityScore ?? 0) > 0)).toBe(true);
    // US-DLR-01：筛选要有多个城市、多个品牌可选，并且必须覆盖「缺坐标降级」这一支
    expect(mockDealers.length).toBeGreaterThanOrEqual(4);
    expect(new Set(mockDealers.map((dealer) => dealer.city)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(mockDealers.map((dealer) => dealer.brand)).size).toBeGreaterThanOrEqual(2);
    expect(
      mockDealers.some((dealer) => dealer.longitude === null || dealer.latitude === null),
    ).toBe(true);
    expect(mockDealers.some((dealer) => dealer.longitude !== null)).toBe(true);
    expect(new Set(mockDealers.map((dealer) => dealer.id)).size).toBe(mockDealers.length);
    expect(mockAdminUsers.map((user) => user.role)).toEqual(['editor', 'reviewer', 'super_admin']);
  });

  it('satisfies US-DATA-01 catalog coverage (12–20 published, energy/price/body coverage)', () => {
    const published = mockCars.filter((car) => car.publishStatus === PublishStatus.PUBLISHED);

    // 在售 12–20 台
    expect(published.length).toBeGreaterThanOrEqual(12);
    expect(published.length).toBeLessThanOrEqual(20);

    // 能源类型 3 类以上，每类至少 2 台
    const byEnergy = new Map<string, number>();
    for (const car of published) {
      byEnergy.set(car.energyType, (byEnergy.get(car.energyType) ?? 0) + 1);
    }
    expect(byEnergy.size).toBeGreaterThanOrEqual(3);
    for (const count of byEnergy.values()) {
      expect(count).toBeGreaterThanOrEqual(2);
    }

    // 价位覆盖 15–50 万，跨度 ≥15 万
    const lows = published.map((car) => car.priceMinCents);
    const highs = published.map((car) => car.priceMaxCents);
    expect(Math.min(...lows) / 1_000_000).toBeLessThanOrEqual(15);
    expect(Math.max(...highs) / 1_000_000).toBeGreaterThanOrEqual(40);
    expect(Math.max(...highs) - Math.min(...lows)).toBeGreaterThanOrEqual(15_000_000);

    // 车身形式覆盖 SUV / 轿车 / MPV
    expect(new Set(published.map((car) => car.bodyStyle))).toEqual(new Set(['suv', 'sedan', 'mpv']));

    // 每台在售车型有主图与至少 2 张详情图
    for (const car of published) {
      expect(car.thumbnailUrl, `${car.name} 缺少主图`).toBeTruthy();
      expect(car.galleryUrls.length, `${car.name} 详情图不足 2 张`).toBeGreaterThanOrEqual(2);
    }
  });

  it('seeds at least one home banner activity (issue #81)', () => {
    // US-DATA-01 演示数据：种子活动要带首页轮播配置，否则首页「品牌活动」段只剩空态说明
    const bannerActivities = mockActivities.filter(
      (activity) => activity.published && activity.showOnHomeBanner && activity.bannerImageUrl,
    );
    expect(bannerActivities.length).toBeGreaterThanOrEqual(1);
    const seed = bannerActivities.find((activity) => activity.id === 'activity-001');
    expect(seed?.bannerImageUrl).toBe('/mock/activities/activity-001.webp');
    expect(seed?.bannerLink).toMatch(/^\/activities/);
  });
});
