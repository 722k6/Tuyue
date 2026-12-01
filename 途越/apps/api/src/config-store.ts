import { Injectable } from '@nestjs/common';
import { AppConfigType, type AppConfigInput, type AppConfigItem } from '@tuyue/contracts';
import { randomUUID } from 'node:crypto';

function cloneItem(item: AppConfigItem): AppConfigItem {
  return { ...item };
}

/**
 * 全局配置项内存存储（US-ADM-12）。
 *
 * 维护车身颜色 / 内饰 / 配置包三类配置，供前台在线选配器（US-CFG-01）读取；
 * 价格修改后前台读取即生效。真实项目应落数据库，这里与 CarStore 一样用内存 Map 代替。
 */
@Injectable()
export class ConfigStore {
  private readonly items = new Map<string, AppConfigItem>();

  constructor() {
    this.reset();
  }

  reset(seed: AppConfigItem[] = defaultConfigs): void {
    this.items.clear();
    for (const item of seed) {
      this.items.set(item.id, cloneItem(item));
    }
  }

  list(type?: AppConfigType): AppConfigItem[] {
    const all = [...this.items.values()].map(cloneItem);
    const filtered = type ? all.filter((item) => item.type === type) : all;
    return filtered.sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'zh-CN'),
    );
  }

  findByType(type: AppConfigType): AppConfigItem[] {
    return this.list(type);
  }

  find(id: string): AppConfigItem | undefined {
    const item = this.items.get(id);
    return item ? cloneItem(item) : undefined;
  }

  create(input: AppConfigInput): AppConfigItem {
    const now = new Date().toISOString();
    const previewImageUrl = input.previewImageUrl?.trim();
    const item: AppConfigItem = {
      id: randomUUID(),
      type: input.type,
      name: input.name.trim(),
      priceCents: input.priceCents,
      ...(previewImageUrl ? { previewImageUrl } : {}),
      sortOrder: input.sortOrder ?? this.nextSortOrder(input.type),
      updatedAt: now,
    };
    this.items.set(item.id, item);
    return cloneItem(item);
  }

  update(id: string, input: AppConfigInput): AppConfigItem | undefined {
    const existing = this.items.get(id);
    if (!existing) return undefined;
    const previewImageUrl = input.previewImageUrl?.trim();
    const updated: AppConfigItem = {
      ...existing,
      type: input.type,
      name: input.name.trim(),
      priceCents: input.priceCents,
      sortOrder: input.sortOrder ?? existing.sortOrder,
      updatedAt: new Date().toISOString(),
    };
    if (previewImageUrl) {
      updated.previewImageUrl = previewImageUrl;
    } else {
      delete updated.previewImageUrl;
    }
    this.items.set(id, updated);
    return cloneItem(updated);
  }

  remove(id: string): boolean {
    return this.items.delete(id);
  }

  private nextSortOrder(type: AppConfigType): number {
    const siblings = this.findByType(type);
    const last = siblings[siblings.length - 1];
    return last ? last.sortOrder + 1 : 0;
  }
}

const defaultConfigs: AppConfigItem[] = [
  {
    id: 'cfg-color-001',
    type: 'color',
    name: '曜石黑',
    priceCents: 0,
    sortOrder: 0,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-color-002',
    type: 'color',
    name: '冰川白',
    priceCents: 0,
    sortOrder: 1,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-color-003',
    type: 'color',
    name: '星云蓝',
    priceCents: 300000,
    sortOrder: 2,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-interior-001',
    type: 'interior',
    name: '曜石黑内饰',
    priceCents: 0,
    sortOrder: 0,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-interior-002',
    type: 'interior',
    name: '米色真皮内饰',
    priceCents: 500000,
    sortOrder: 1,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-package-001',
    type: 'package',
    name: '舒适包',
    priceCents: 800000,
    sortOrder: 0,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-package-002',
    type: 'package',
    name: '科技包',
    priceCents: 1500000,
    sortOrder: 1,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'cfg-package-003',
    type: 'package',
    name: '尊享包',
    priceCents: 2500000,
    sortOrder: 2,
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
];
