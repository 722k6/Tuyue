import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import type { DealerDto, DealerFilterOptions } from '@tuyue/contracts';
import { mockDealers } from '@tuyue/test-utils';
import {
  buildDealerFilterOptions,
  filterDealers,
  parseDealerQuery,
} from './dealer-filter.js';

/**
 * 经销商网络（US-DLR-01）。
 *
 * 筛选放在服务端而不是前端 `filter`：门店数量会随业务增长，前端全量拉取再过滤
 * 会让首屏带着一堆用户看不到的门店数据；同时地址栏里的 `city` / `brand` 参数
 * 只有服务端能保证语义（前端自己过滤时，URL 直接改参数就会和列表不一致）。
 */
@Controller('v1/dealers')
export class DealersController {
  /** 筛选下拉候选项。必须先于通配路由声明，避免以后加 `:id` 时被当成门店 ID。 */
  @Get('filters')
  listFilters(): DealerFilterOptions {
    return buildDealerFilterOptions(mockDealers);
  }

  @Get()
  @ApiQuery({ name: 'city', required: false, description: '城市，如 上海' })
  @ApiQuery({ name: 'brand', required: false, description: '授权品牌，如 途越·新能源' })
  listDealers(@Query() rawQuery: Record<string, unknown>): DealerDto[] {
    return filterDealers(mockDealers, parseDealerQuery(rawQuery));
  }
}
