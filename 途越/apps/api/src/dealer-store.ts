import { Injectable } from '@nestjs/common';
import { type DealerDto, type DealerInput } from '@tuyue/contracts';
import { mockDealers } from '@tuyue/test-utils';
import { randomUUID } from 'node:crypto';

export interface DealerListQuery {
  keyword?: string;
  page?: number | string;
  pageSize?: number | string;
}

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

function cloneDealer(dealer: DealerDto): DealerDto {
  return { ...dealer };
}

export interface DealerPage {
  total: number;
  page: number;
  pageSize: number;
  items: DealerDto[];
}

/**
 * 门店内存存储（US-ADM-40）。
 *
 * 后台门店增删改查，支持按关键字搜索与分页；前台列表（US-DLR-01）读同一份数据。
 * 真实项目应落数据库，这里与 CarStore 一样用内存 Map 代替。
 */
@Injectable()
export class DealerStore {
  private readonly dealers = new Map<string, DealerDto>();

  constructor() {
    this.reset();
  }

  reset(seed: DealerDto[] = mockDealers): void {
    this.dealers.clear();
    for (const dealer of seed) {
      this.dealers.set(dealer.id, cloneDealer(dealer));
    }
  }

  list(query: DealerListQuery = {}): DealerPage {
    const keyword = query.keyword?.trim().toLowerCase() ?? '';
    const page = Math.max(1, Number(query.page ?? 1) || 1);
    const pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Number(query.pageSize ?? DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE),
    );

    const all = [...this.dealers.values()].map(cloneDealer);
    const filtered = keyword
      ? all.filter(
          (dealer) =>
            dealer.name.toLowerCase().includes(keyword) ||
            dealer.address.toLowerCase().includes(keyword),
        )
      : all;

    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    return { total: filtered.length, page, pageSize, items };
  }

  find(id: string): DealerDto | undefined {
    const dealer = this.dealers.get(id);
    return dealer ? cloneDealer(dealer) : undefined;
  }

  create(input: DealerInput): DealerDto {
    const dealer: DealerDto = {
      id: randomUUID(),
      name: input.name.trim(),
      city: input.city.trim(),
      brand: input.brand.trim(),
      address: input.address.trim(),
      longitude: input.longitude,
      latitude: input.latitude,
      phone: input.phone.trim(),
      businessHours: input.businessHours.trim(),
    };
    this.dealers.set(dealer.id, dealer);
    return cloneDealer(dealer);
  }

  update(id: string, input: DealerInput): DealerDto | undefined {
    if (!this.dealers.has(id)) return undefined;
    const dealer: DealerDto = {
      id,
      name: input.name.trim(),
      city: input.city.trim(),
      brand: input.brand.trim(),
      address: input.address.trim(),
      longitude: input.longitude,
      latitude: input.latitude,
      phone: input.phone.trim(),
      businessHours: input.businessHours.trim(),
    };
    this.dealers.set(id, dealer);
    return cloneDealer(dealer);
  }

  remove(id: string): boolean {
    return this.dealers.delete(id);
  }
}
