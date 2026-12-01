import type { DealerDto, DealerFilterOptions, DealerQuery } from '@tuyue/contracts';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * 把任意 query 收窄成 DealerQuery。
 * 空字符串等价于「不限」——前端清空下拉后地址栏可能留下 `?city=`，
 * 如果照原样比较就会查出 0 条，看起来像是数据丢了。
 */
export function parseDealerQuery(rawQuery: Record<string, unknown>): DealerQuery {
  const query: DealerQuery = {};
  const city = text(rawQuery.city);
  const brand = text(rawQuery.brand);
  if (city) query.city = city;
  if (brand) query.brand = brand;
  return query;
}

export function filterDealers(dealers: readonly DealerDto[], query: DealerQuery): DealerDto[] {
  return dealers.filter(
    (dealer) =>
      (!query.city || dealer.city === query.city) && (!query.brand || dealer.brand === query.brand),
  );
}

/** 下拉候选项由服务端下发，前端不需要按当前结果集猜城市列表。 */
export function buildDealerFilterOptions(dealers: readonly DealerDto[]): DealerFilterOptions {
  const unique = (values: string[]): string[] =>
    [...new Set(values.filter((value) => value.trim().length > 0))].sort((a, b) =>
      a.localeCompare(b, 'zh-Hans-CN'),
    );
  return {
    cities: unique(dealers.map((dealer) => dealer.city)),
    brands: unique(dealers.map((dealer) => dealer.brand)),
  };
}
