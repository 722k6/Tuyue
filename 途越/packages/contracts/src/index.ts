export const SortDirection = { ASC: 'asc', DESC: 'desc' } as const;
export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

export interface ApiResponse<T> {
  success: true;
  data: T;
  requestId: string;
}

export interface ApiError {
  success: false;
  error: { code: string; message: string; details?: Record<string, unknown> };
  requestId: string;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: SortDirection;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const EnergyType = {
  GASOLINE: 'gasoline',
  HYBRID: 'hybrid',
  ELECTRIC: 'electric',
} as const;
export type EnergyType = (typeof EnergyType)[keyof typeof EnergyType];

/** US-CAR-03 访客端车身形式筛选。新增值只能做向后兼容扩展。 */
export const BodyStyle = {
  SUV: 'suv',
  SEDAN: 'sedan',
  MPV: 'mpv',
} as const;
export type BodyStyle = (typeof BodyStyle)[keyof typeof BodyStyle];

export const CarCatalogSort = {
  PRICE: 'price',
  POPULARITY: 'popularity',
} as const;
export type CarCatalogSort = (typeof CarCatalogSort)[keyof typeof CarCatalogSort];

/** US-CAR-03 / US-SRC-01 共用的前台车型目录查询契约。金额单位固定为分。 */
export interface CarCatalogQuery {
  keyword?: string;
  energyType?: EnergyType;
  bodyStyle?: BodyStyle;
  minPriceCents?: number;
  maxPriceCents?: number;
  sortBy?: CarCatalogSort;
  sortDirection?: SortDirection;
}

export const PublishStatus = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  PUBLISHED: 'published',
  OFFLINE: 'offline',
} as const;
export type PublishStatus = (typeof PublishStatus)[keyof typeof PublishStatus];

/**
 * 参数分组（US-CAR-12 维护分组，US-CMP-02 按分组对齐渲染）。
 * `group` 在 CarParameter 上是可选字段：未分组的历史数据由对比模块按 code 兜底归类，
 * 因此本字段属于向后兼容的新增项。
 */
export const CarParameterGroup = {
  POWER: 'power',
  SIZE: 'size',
  SAFETY: 'safety',
  SMART: 'smart',
  OTHER: 'other',
} as const;
export type CarParameterGroup = (typeof CarParameterGroup)[keyof typeof CarParameterGroup];

export const CarParameterGroupLabel: Record<CarParameterGroup, string> = {
  power: '动力',
  size: '尺寸',
  safety: '安全',
  smart: '智能',
  other: '其他',
};

/** 对比表的固定分组顺序，避免不同车企参数顺序不一致。 */
export const CarParameterGroupOrder: CarParameterGroup[] = [
  CarParameterGroup.POWER,
  CarParameterGroup.SIZE,
  CarParameterGroup.SAFETY,
  CarParameterGroup.SMART,
  CarParameterGroup.OTHER,
];

export interface CarParameter {
  code: string;
  label: string;
  value: string;
  unit?: string;
  group?: CarParameterGroup;
}

export interface CarConfigOption {
  id: string;
  type: 'color' | 'interior' | 'package';
  name: string;
  priceCents: number;
  previewImageUrl?: string;
}

export interface CarSummary {
  id: string;
  name: string;
  series: string;
  energyType: EnergyType;
  bodyStyle?: BodyStyle;
  aliases?: string[];
  tagline: string;
  thumbnailUrl: string;
  priceMinCents: number;
  priceMaxCents: number;
  popularityScore?: number;
  /** 前台列表排序权重，越大越靠前（US-ADM-13）。 */
  sortWeight?: number;
  /** 推荐位开关：推荐车型在前台置顶并显示角标（US-ADM-13）。 */
  recommended?: boolean;
  publishStatus: PublishStatus;
}

export interface CarImage {
  id: string;
  url: string;
  isCover: boolean;
}

export interface CarDetail extends CarSummary {
  galleryUrls: string[];
  images: CarImage[];
  description: string;
  parameters: CarParameter[];
  configOptions: CarConfigOption[];
  updatedAt: string;
}

export const CAR_LIMITS = {
  name: { min: 2, max: 20 },
  series: { min: 2, max: 20 },
  tagline: { min: 4, max: 30 },
  description: { min: 10, max: 500 },
  priceCents: { min: 0, max: 100_000_000 },
  images: { max: 9 },
  imageBytes: 5 * 1024 * 1024,
} as const;

export const CAR_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface CarDraftInput {
  name: string;
  series: string;
  energyType: EnergyType;
  tagline: string;
  description: string;
  priceMinCents: number;
  priceMaxCents: number;
  publishStatus: PublishStatus;
}

export interface CarImageInput {
  id?: string;
  url: string;
  isCover: boolean;
}

export interface CarFieldError {
  field: string;
  message: string;
}

function checkText(
  field: string,
  label: string,
  value: string,
  limit: { min: number; max: number },
): CarFieldError[] {
  const text = value.trim();
  if (!text) return [{ field, message: `${label}不能为空` }];
  if (text.length < limit.min || text.length > limit.max) {
    return [{ field, message: `${label}长度需为 ${limit.min}-${limit.max} 个字符` }];
  }
  return [];
}

export function validateCarDraft(input: CarDraftInput): CarFieldError[] {
  const errors: CarFieldError[] = [
    ...checkText('name', '车型名称', input.name, CAR_LIMITS.name),
    ...checkText('series', '所属系列', input.series, CAR_LIMITS.series),
    ...checkText('tagline', '一句话卖点', input.tagline, CAR_LIMITS.tagline),
    ...checkText('description', '车型描述', input.description, CAR_LIMITS.description),
  ];

  if (!Object.values(EnergyType).includes(input.energyType)) {
    errors.push({ field: 'energyType', message: '请选择有效的能源类型' });
  }
  if (!Object.values(PublishStatus).includes(input.publishStatus)) {
    errors.push({ field: 'publishStatus', message: '请选择有效的发布状态' });
  }

  const { min, max } = CAR_LIMITS.priceCents;
  const checkPrice = (field: string, label: string, value: number): void => {
    if (!Number.isInteger(value) || value < min || value > max) {
      errors.push({ field, message: `${label}需为 ${min / 100}-${max / 100} 万元之间的整数分` });
    }
  };
  checkPrice('priceMinCents', '最低价', input.priceMinCents);
  checkPrice('priceMaxCents', '最高价', input.priceMaxCents);
  if (input.priceMaxCents < input.priceMinCents) {
    errors.push({ field: 'priceMaxCents', message: '最高价不能低于最低价' });
  }
  return errors;
}

/* ------------------------------------------------------------------ *
 * US-ADM-13 车型排序 / 推荐调整
 * ------------------------------------------------------------------ */

export const CAR_RANKING_LIMITS = {
  sortWeight: { min: 0, max: 9999 },
} as const;

export interface CarRankingUpdateRequest {
  sortWeight: number;
  recommended: boolean;
  /** 客户端读取到的版本时间；传入时做乐观锁校验，阻止覆盖他人刚保存的改动。 */
  expectedUpdatedAt?: string;
}

export function validateCarRanking(input: CarRankingUpdateRequest): CarFieldError[] {
  const errors: CarFieldError[] = [];
  const { min, max } = CAR_RANKING_LIMITS.sortWeight;
  if (!Number.isInteger(input?.sortWeight) || input.sortWeight < min || input.sortWeight > max) {
    errors.push({ field: 'sortWeight', message: `权重需为 ${min}-${max} 之间的整数` });
  }
  if (typeof input?.recommended !== 'boolean') {
    errors.push({ field: 'recommended', message: '推荐位状态必须为布尔值' });
  }
  return errors;
}

/* ------------------------------------------------------------------ *
 * US-CAR-12 车型参数管理
 * ------------------------------------------------------------------ */

export const CAR_PARAMETER_LIMITS = {
  max: 60,
  code: { min: 1, max: 40 },
  label: { min: 1, max: 20 },
  value: { min: 1, max: 40 },
  unit: { max: 12 },
} as const;

export interface CarParametersUpdateRequest {
  parameters: CarParameter[];
}

/**
 * 参数由后台整体覆盖保存。这里返回字段级错误，前端按 `parameters[i].field`
 * 定位到具体行，避免只提示「保存失败」却不知道是哪一条参数有问题。
 */
export function validateCarParameters(parameters: CarParameter[]): CarFieldError[] {
  const errors: CarFieldError[] = [];
  if (parameters.length > CAR_PARAMETER_LIMITS.max) {
    errors.push({
      field: 'parameters',
      message: `每个车型最多维护 ${CAR_PARAMETER_LIMITS.max} 条参数`,
    });
  }

  const seen = new Map<string, number>();
  parameters.forEach((parameter, index) => {
    const item = parameter as CarParameter | null;
    const prefix = `parameters[${index}]`;
    const code = item?.code?.trim() ?? '';
    const label = item?.label?.trim() ?? '';
    const value = item?.value?.trim() ?? '';
    const unit = item?.unit?.trim() ?? '';

    if (!code) {
      errors.push({ field: `${prefix}.code`, message: '参数代码不能为空' });
    } else if (code.length > CAR_PARAMETER_LIMITS.code.max) {
      errors.push({
        field: `${prefix}.code`,
        message: `参数代码不能超过 ${CAR_PARAMETER_LIMITS.code.max} 个字符`,
      });
    } else {
      const key = code.toLowerCase();
      const firstIndex = seen.get(key);
      if (firstIndex === undefined) {
        seen.set(key, index);
      } else {
        errors.push({
          field: `${prefix}.code`,
          message: `参数代码与第 ${firstIndex + 1} 条重复`,
        });
      }
    }

    if (!label) {
      errors.push({ field: `${prefix}.label`, message: '参数名称不能为空' });
    } else if (label.length > CAR_PARAMETER_LIMITS.label.max) {
      errors.push({
        field: `${prefix}.label`,
        message: `参数名称不能超过 ${CAR_PARAMETER_LIMITS.label.max} 个字符`,
      });
    }

    if (!value) {
      errors.push({ field: `${prefix}.value`, message: '参数值不能为空' });
    } else if (value.length > CAR_PARAMETER_LIMITS.value.max) {
      errors.push({
        field: `${prefix}.value`,
        message: `参数值不能超过 ${CAR_PARAMETER_LIMITS.value.max} 个字符`,
      });
    }

    if (unit.length > CAR_PARAMETER_LIMITS.unit.max) {
      errors.push({
        field: `${prefix}.unit`,
        message: `单位不能超过 ${CAR_PARAMETER_LIMITS.unit.max} 个字符`,
      });
    }

    if (item?.group !== undefined && !Object.values(CarParameterGroup).includes(item.group)) {
      errors.push({ field: `${prefix}.group`, message: '请选择有效的参数分组' });
    }
  });

  return errors;
}

export function normalizeCarImages(images: CarImageInput[]): CarImage[] {
  const seen = new Set<string>();
  const picked = images
    .filter((image) => {
      const url = image.url.trim();
      if (!url || seen.has(url)) return false;
      seen.add(url);
      return true;
    })
    .slice(0, CAR_LIMITS.images.max);
  const coverIndex = Math.max(
    0,
    picked.findIndex((image) => image.isCover),
  );
  return picked.map((image, index) => ({
    id: image.id ?? `img-${index + 1}`,
    url: image.url.trim(),
    isCover: index === coverIndex,
  }));
}

/* ------------------------------------------------------------------ *
 * US-CAR-13 车型上下架
 * ------------------------------------------------------------------ */

export const CarStatusAction = {
  PUBLISH: 'publish',
  OFFLINE: 'offline',
} as const;
export type CarStatusAction = (typeof CarStatusAction)[keyof typeof CarStatusAction];

export interface CarStatusChangeRequest {
  action: CarStatusAction;
  /** 操作人标识；缺省时由服务端记为 system。US-SYS-01 接入真实登录后可换成 Token 中的用户名。 */
  actor?: string;
  /** 下架原因，写入操作留痕，便于排查「为什么官网看不到这台车」。 */
  reason?: string;
}

export interface CarStatusAuditLog {
  id: string;
  carId: string;
  carName: string;
  action: CarStatusAction;
  fromStatus: PublishStatus;
  toStatus: PublishStatus;
  actor: string;
  reason: string | null;
  occurredAt: string;
}

/** 后台车型条目：比前台 CarSummary 多出留痕条数与更新时间。 */
export interface AdminCarListItem extends CarSummary {
  updatedAt: string;
  auditLogCount: number;
}

/** 后台分页检索条目：带版本时间，供排序/推荐位编辑做并发冲突校验。 */
export interface AdminCarSearchItem extends CarSummary {
  updatedAt: string;
}

export interface CarStatusChangeResponse {
  car: AdminCarListItem;
  log: CarStatusAuditLog;
}

/* ------------------------------------------------------------------ *
 * US-ADM-02 内容审核发布
 * ------------------------------------------------------------------ */

export const CarReviewAction = {
  SUBMIT: 'submit',
  APPROVE: 'approve',
  REJECT: 'reject',
} as const;
export type CarReviewAction = (typeof CarReviewAction)[keyof typeof CarReviewAction];

export interface CarReviewRequest {
  action: CarReviewAction;
  /** 驳回时必填；通过和提交时可选。 */
  comment?: string;
  /** 操作人标识；缺省时优先取请求头 x-admin-user，再缺省为 system。 */
  actor?: string;
}

export interface CarReviewLog {
  id: string;
  carId: string;
  carName: string;
  action: CarReviewAction;
  fromStatus: PublishStatus;
  toStatus: PublishStatus;
  actor: string;
  comment: string | null;
  occurredAt: string;
}

export interface CarReviewResponse {
  car: AdminCarListItem;
  log: CarReviewLog;
}

export const AdminRole = {
  EDITOR: 'editor',
  REVIEWER: 'reviewer',
  SUPER_ADMIN: 'super_admin',
} as const;
export type AdminRole = (typeof AdminRole)[keyof typeof AdminRole];

export type PermissionCode = 'content:edit' | 'content:review' | 'content:publish' | 'admin:manage';

/** 固定三角色的权限矩阵；US-SYS-01 接入真实鉴权后应由服务端 Token 解析复用。 */
export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, PermissionCode[]> = {
  editor: ['content:edit'],
  reviewer: ['content:review', 'content:publish'],
  super_admin: ['content:edit', 'content:review', 'content:publish', 'admin:manage'],
};

export interface MockLoginRequest {
  username: string;
  role?: AdminRole;
}
export interface LoginRequest {
  username: string;
  password: string;
}
export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  permissions: PermissionCode[];
}
export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  expiresAt: string;
}
/** US-ADM-01 创建管理员账号入参。 */
export interface CreateAdminUserRequest {
  username: string;
  password: string;
  role: AdminRole;
  displayName?: string;
}

export interface AiChatRequest {
  message: string;
  conversationId?: string;
}
export type AiStreamEvent =
  | { type: 'message'; content: string }
  | { type: 'recommendation'; recommendation: AiRecommendation }
  | { type: 'done' }
  | { type: 'error'; code: string; message: string };
export interface AiRecommendation {
  carIds: string[];
  reasons: string[];
  matchedConditions: string[];
  missingConditions: string[];
}

export interface CompareItem {
  carId: string;
  addedAt: string;
}
export interface CompareParameterRow {
  code: string;
  label: string;
  valuesByCarId: Record<string, string | null>;
  different: boolean;
  unit?: string;
  group?: CarParameterGroup;
}

/* ------------------------------------------------------------------ *
 * US-CMP-01 加入对比与对比栏 / US-CMP-02 对比表对齐渲染
 * ------------------------------------------------------------------ */

/** 对比上限：最多 4 台（PRD F-04 与用户故事验收要点）。 */
export const COMPARE_MAX_SIZE = 4;

/** 服务端保存的对比项，附带车型摘要，前端对比栏可直接渲染而无需二次请求。 */
export interface CompareSelectionItem extends CompareItem {
  car: CarSummary;
}

export interface CompareListResponse {
  visitorId: string;
  maxSize: number;
  items: CompareSelectionItem[];
}

export interface CompareAddRequest {
  carId: string;
}

export interface CompareMatrixColumn {
  carId: string;
  name: string;
  series: string;
  energyType: EnergyType;
  thumbnailUrl: string;
  priceMinCents: number;
  priceMaxCents: number;
}

export interface CompareParameterGroupDto {
  group: CarParameterGroup;
  label: string;
  rows: CompareParameterRow[];
}

export interface CompareMatrixResponse {
  carIds: string[];
  columns: CompareMatrixColumn[];
  groups: CompareParameterGroupDto[];
  /** 并集参数总行数（含全部车型都没有值的空分组已剔除后的行数）。 */
  totalRows: number;
  /** 存在差异的行数，用于「差异高亮」与移动端默认只看差异。 */
  differentRows: number;
  /** 缺失单元格数量，即被渲染成占位符的格子个数。 */
  missingCells: number;
}

export interface ConfigurationSelection {
  carId: string;
  optionIds: string[];
}
export interface QuoteResult {
  carId: string;
  basePriceCents: number;
  optionsPriceCents: number;
  totalPriceCents: number;
  currency: 'CNY';
}

export interface ActivityDto {
  id: string;
  name: string;
  coverImageUrl: string;
  startsAt: string;
  endsAt: string;
  summary: string;
  published: boolean;
  /** 是否进入官网首页轮播（US-ADM-31）。 */
  showOnHomeBanner?: boolean;
  bannerImageUrl?: string;
  bannerLink?: string;
  bannerOrder?: number;
}

/** US-ADM-30 活动创建/编辑入参。 */
export interface ActivityDraftInput {
  name: string;
  coverImageUrl: string;
  startsAt: string;
  endsAt: string;
  summary: string;
  published: boolean;
  showOnHomeBanner?: boolean;
  bannerImageUrl?: string;
  bannerLink?: string;
  bannerOrder?: number;
}

export const ACTIVITY_LIMITS = {
  name: { min: 2, max: 40 },
  summary: { min: 2, max: 500 },
  bannerOrder: { min: 0, max: 999 },
  bannerImageBytes: 5 * 1024 * 1024,
} as const;

export const BANNER_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** 首页只消费轮播所需字段，避免把后台编辑字段泄漏给前台。 */
export interface HomeBanner {
  id: string;
  name: string;
  imageUrl: string;
  link: string;
  order: number;
}

export interface BannerImageUploadResponse {
  url: string;
}

export const ActivityStatus = {
  UPCOMING: 'upcoming',
  ONGOING: 'ongoing',
  ENDED: 'ended',
} as const;
export type ActivityStatus = (typeof ActivityStatus)[keyof typeof ActivityStatus];

/** 后台列表展示用：在活动数据上附带按当前时间算出的状态。 */
export interface ActivityAdminView extends ActivityDto {
  status: ActivityStatus;
}

export function resolveActivityStatus(
  activity: ActivityDto,
  now: Date = new Date(),
): ActivityStatus {
  const start = new Date(activity.startsAt).getTime();
  const end = new Date(activity.endsAt).getTime();
  const time = now.getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return ActivityStatus.ENDED;
  if (time < start) return ActivityStatus.UPCOMING;
  if (time > end) return ActivityStatus.ENDED;
  return ActivityStatus.ONGOING;
}

export function validateActivityDraft(input: ActivityDraftInput): CarFieldError[] {
  const errors: CarFieldError[] = [];
  const name = input?.name?.trim() ?? '';
  const summary = input?.summary?.trim() ?? '';
  if (name.length < ACTIVITY_LIMITS.name.min || name.length > ACTIVITY_LIMITS.name.max) {
    errors.push({
      field: 'name',
      message: `活动名称长度需为 ${ACTIVITY_LIMITS.name.min}-${ACTIVITY_LIMITS.name.max} 个字符`,
    });
  }
  if (
    summary.length < ACTIVITY_LIMITS.summary.min ||
    summary.length > ACTIVITY_LIMITS.summary.max
  ) {
    errors.push({
      field: 'summary',
      message: `活动正文长度需为 ${ACTIVITY_LIMITS.summary.min}-${ACTIVITY_LIMITS.summary.max} 个字符`,
    });
  }
  if (typeof input?.coverImageUrl !== 'string' || !input.coverImageUrl.trim()) {
    errors.push({ field: 'coverImageUrl', message: '请填写封面图地址' });
  }
  const start = new Date(input?.startsAt ?? '').getTime();
  const end = new Date(input?.endsAt ?? '').getTime();
  if (Number.isNaN(start)) errors.push({ field: 'startsAt', message: '开始时间格式不正确' });
  if (Number.isNaN(end)) errors.push({ field: 'endsAt', message: '结束时间格式不正确' });
  if (!Number.isNaN(start) && !Number.isNaN(end) && start >= end) {
    errors.push({ field: 'endsAt', message: '结束时间必须晚于开始时间' });
  }
  if (input?.showOnHomeBanner) {
    const image = input.bannerImageUrl?.trim() ?? '';
    const link = input.bannerLink?.trim() ?? '';
    if (!image) errors.push({ field: 'bannerImageUrl', message: '请上传 banner 图片' });
    if (!/^(?:https:\/\/[^\s]+|\/(?!\/)[^\s]*)$/.test(link)) {
      errors.push({ field: 'bannerLink', message: '跳转链接需为站内路径或 HTTPS 地址' });
    }
    const order = input.bannerOrder;
    if (
      !Number.isInteger(order) ||
      order! < ACTIVITY_LIMITS.bannerOrder.min ||
      order! > ACTIVITY_LIMITS.bannerOrder.max
    ) {
      errors.push({
        field: 'bannerOrder',
        message: `轮播顺序需为 ${ACTIVITY_LIMITS.bannerOrder.min}-${ACTIVITY_LIMITS.bannerOrder.max} 的整数`,
      });
    }
  }
  return errors;
}

/* ------------------------------------------------------------------ *
 * US-DLR-01 经销商查找
 * ------------------------------------------------------------------ */

/**
 * 门店数据。
 *
 * PRD 的 Dealer 实体只要求「门店名 / 地址 / 经纬度 / 电话」，`city`、`brand` 是
 * US-DLR-01「按城市、品牌筛选」引入的字段：城市用于就近查找，品牌用于区分
 * 「途越」与「途越·新能源」两条产品线的授权门店。
 *
 * 经纬度允许为 `null`：门店地址解析失败或刚录入还没定位时坐标可能缺失，
 * 此时前台必须降级成地址文本，而不是把 0,0 打到地图上（几内亚湾的空白点）。
 */
export interface DealerDto {
  id: string;
  name: string;
  city: string;
  brand: string;
  address: string;
  longitude: number | null;
  latitude: number | null;
  phone: string;
  businessHours: string;
  imageUrl?: string;
}

export interface DealerQuery {
  city?: string;
  brand?: string;
}

/** 筛选下拉的候选项由服务端下发，避免前端按当前结果集硬编码城市列表。 */
export interface DealerFilterOptions {
  cities: string[];
  brands: string[];
}

/**
 * 是否具备可用坐标（类型守卫）。
 * 前台地图与「无坐标降级」共用同一个判断，防止两边各写一套 `!== null` 后跑偏。
 */
export function hasDealerCoordinate(
  dealer: DealerDto,
): dealer is DealerDto & { longitude: number; latitude: number } {
  return (
    typeof dealer.longitude === 'number' &&
    typeof dealer.latitude === 'number' &&
    Number.isFinite(dealer.longitude) &&
    Number.isFinite(dealer.latitude)
  );
}

// ===== US-ADM-12 后台配置项维护 =====

/** 配置项类型，与 CarConfigOption.type 对齐：车身颜色 / 内饰 / 配置包。 */
export const AppConfigType = {
  COLOR: 'color',
  INTERIOR: 'interior',
  PACKAGE: 'package',
} as const;
export type AppConfigType = (typeof AppConfigType)[keyof typeof AppConfigType];

export const APP_CONFIG_TYPE_LABEL: Record<AppConfigType, string> = {
  color: '车身颜色',
  interior: '内饰',
  package: '配置包',
};

/** 全局配置项，供前台在线选配器（US-CFG-01）读取，价格修改后前台立即生效。 */
export interface AppConfigItem {
  id: string;
  type: AppConfigType;
  name: string;
  priceCents: number;
  previewImageUrl?: string;
  sortOrder: number;
  updatedAt: string;
}

/** 创建 / 更新配置项的入参。 */
export interface AppConfigInput {
  type: AppConfigType;
  name: string;
  priceCents: number;
  previewImageUrl?: string;
  sortOrder?: number;
}

export const APP_CONFIG_LIMITS = {
  name: { min: 1, max: 20 },
  priceCents: { min: 0, max: 100_000_000 },
  sortOrder: { min: 0, max: 9999 },
} as const;

export interface AppConfigFieldError {
  field: string;
  message: string;
}

/** 校验配置项入参，返回错误列表（空数组表示通过）。 */
export function validateAppConfig(input: AppConfigInput): AppConfigFieldError[] {
  const errors: AppConfigFieldError[] = [];
  if (!input || typeof input !== 'object') {
    return [{ field: 'config', message: '配置项入参不能为空' }];
  }
  if (!Object.values(AppConfigType).includes(input.type)) {
    errors.push({ field: 'type', message: '配置类型无效，可选：color / interior / package' });
  }
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < APP_CONFIG_LIMITS.name.min) {
    errors.push({ field: 'name', message: '配置名称不能为空' });
  } else if (name.length > APP_CONFIG_LIMITS.name.max) {
    errors.push({ field: 'name', message: `配置名称不能超过 ${APP_CONFIG_LIMITS.name.max} 字` });
  }
  if (typeof input.priceCents !== 'number' || !Number.isFinite(input.priceCents)) {
    errors.push({ field: 'priceCents', message: '价格必填，且必须为数字（单位：分）' });
  } else if (
    input.priceCents < APP_CONFIG_LIMITS.priceCents.min ||
    input.priceCents > APP_CONFIG_LIMITS.priceCents.max
  ) {
    errors.push({ field: 'priceCents', message: '价格超出合法范围' });
  }
  if (input.sortOrder !== undefined) {
    if (typeof input.sortOrder !== 'number' || !Number.isInteger(input.sortOrder)) {
      errors.push({ field: 'sortOrder', message: '排序值必须为整数' });
    } else if (
      input.sortOrder < APP_CONFIG_LIMITS.sortOrder.min ||
      input.sortOrder > APP_CONFIG_LIMITS.sortOrder.max
    ) {
      errors.push({ field: 'sortOrder', message: '排序值超出合法范围' });
    }
  }
  return errors;
}

// ===== US-ADM-40 后台门店维护 =====

/** 门店创建 / 更新入参（后台维护）。city / brand 与 DealerDto 对齐，供前台按城市、品牌筛选（US-DLR-01）。 */
export interface DealerInput {
  name: string;
  city: string;
  brand: string;
  address: string;
  /**
   * 经纬度允许成对为 `null`，表示坐标待录入（issue #75）。
   *
   * 之前入参强制为数字，后台编辑无坐标门店时只能用 0 占位，保存后把 null 写成
   * (0,0)，前台地图会把这台门店画到几内亚湾海面上。字段本身仍然必传：
   * 「没传」(undefined) 与「明确留空」(null) 不是一回事。
   */
  longitude: number | null;
  latitude: number | null;
  phone: string;
  businessHours: string;
}

export const DEALER_LIMITS = {
  name: { min: 1, max: 50 },
  city: { min: 1, max: 20 },
  brand: { min: 1, max: 20 },
  address: { min: 1, max: 120 },
  phone: { max: 20 },
  businessHours: { max: 40 },
} as const;

export interface DealerFieldError {
  field: string;
  message: string;
}

/** 校验门店入参，返回错误列表（空数组表示通过）。 */
export function validateDealer(input: DealerInput): DealerFieldError[] {
  const errors: DealerFieldError[] = [];
  if (!input || typeof input !== 'object') {
    return [{ field: 'dealer', message: '门店入参不能为空' }];
  }
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < DEALER_LIMITS.name.min) {
    errors.push({ field: 'name', message: '门店名不能为空' });
  } else if (name.length > DEALER_LIMITS.name.max) {
    errors.push({ field: 'name', message: `门店名不能超过 ${DEALER_LIMITS.name.max} 字` });
  }
  const city = typeof input.city === 'string' ? input.city.trim() : '';
  if (city.length < DEALER_LIMITS.city.min) {
    errors.push({ field: 'city', message: '城市不能为空' });
  } else if (city.length > DEALER_LIMITS.city.max) {
    errors.push({ field: 'city', message: `城市不能超过 ${DEALER_LIMITS.city.max} 字` });
  }
  const brand = typeof input.brand === 'string' ? input.brand.trim() : '';
  if (brand.length < DEALER_LIMITS.brand.min) {
    errors.push({ field: 'brand', message: '品牌不能为空' });
  } else if (brand.length > DEALER_LIMITS.brand.max) {
    errors.push({ field: 'brand', message: `品牌不能超过 ${DEALER_LIMITS.brand.max} 字` });
  }
  const address = typeof input.address === 'string' ? input.address.trim() : '';
  if (address.length < DEALER_LIMITS.address.min) {
    errors.push({ field: 'address', message: '门店地址不能为空' });
  } else if (address.length > DEALER_LIMITS.address.max) {
    errors.push({ field: 'address', message: `门店地址不能超过 ${DEALER_LIMITS.address.max} 字` });
  }
  /**
   * 坐标选填，但必须成对：同时留空（坐标待录入）或同时填写。
   *
   * 只填一半属于误操作——单边坐标在前台既不能定位也不能导航，还会让后续
   * 「补一个 0」的降级写法重新出现。
   */
  const longitudeMissing = input.longitude === null || input.longitude === undefined;
  const latitudeMissing = input.latitude === null || input.latitude === undefined;
  if (longitudeMissing !== latitudeMissing) {
    errors.push({ field: 'coordinate', message: '经度与纬度需成对填写，或同时留空' });
  } else if (!longitudeMissing) {
    if (typeof input.longitude !== 'number' || !Number.isFinite(input.longitude)) {
      errors.push({ field: 'longitude', message: '经度必须为数字' });
    } else if (input.longitude < -180 || input.longitude > 180) {
      errors.push({ field: 'longitude', message: '经度必须在 -180 ~ 180 之间' });
    }
    if (typeof input.latitude !== 'number' || !Number.isFinite(input.latitude)) {
      errors.push({ field: 'latitude', message: '纬度必须为数字' });
    } else if (input.latitude < -90 || input.latitude > 90) {
      errors.push({ field: 'latitude', message: '纬度必须在 -90 ~ 90 之间' });
    }
  }
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  if (phone && phone.length > DEALER_LIMITS.phone.max) {
    errors.push({ field: 'phone', message: `电话不能超过 ${DEALER_LIMITS.phone.max} 字` });
  }
  const businessHours = typeof input.businessHours === 'string' ? input.businessHours.trim() : '';
  if (businessHours && businessHours.length > DEALER_LIMITS.businessHours.max) {
    errors.push({
      field: 'businessHours',
      message: `营业时间不能超过 ${DEALER_LIMITS.businessHours.max} 字`,
    });
  }
  return errors;
}
export interface AnalyticsEvent {
  id: string;
  name: string;
  occurredAt: string;
  properties: Record<string, string | number | boolean | null>;
}
/* ------------------------------------------------------------------ *
 * US-ADM-50 数据看板
 * ------------------------------------------------------------------ */

export const DashboardRange = {
  LAST_7_DAYS: '7d',
  LAST_30_DAYS: '30d',
  LAST_90_DAYS: '90d',
} as const;
export type DashboardRange = (typeof DashboardRange)[keyof typeof DashboardRange];

export const DASHBOARD_RANGE_DAYS: Record<DashboardRange, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

export const DASHBOARD_RANGE_LABEL: Record<DashboardRange, string> = {
  '7d': '近 7 天',
  '30d': '近 30 天',
  '90d': '近 90 天',
};

/** 趋势图的一天。`date` 固定为 `YYYY-MM-DD`，避免时区把柱子挪到前一天。 */
export interface DashboardTrendPoint {
  date: string;
  pv: number;
  uv: number;
}

export interface DashboardPopularCar {
  carId: string;
  /** 车型名；老接口只有 carId，前端做兜底展示。 */
  name?: string;
  views: number;
}

/**
 * 上一等长周期的同一组指标，用来算环比。
 * 服务端只给绝对值，百分比放前端算：一处取整，不会出现「卡片 12.4%、详情 12%」的对不上。
 */
export interface DashboardComparison {
  periodStart: string;
  periodEnd: string;
  totalVisits: number;
  uniqueVisitors: number;
  aiUsageCount: number;
  comparisonCount: number;
  activityImpressions: number;
}

/* ------------------------------------------------------------------ *
 * US-AI-01 自然语言选车推荐
 * ------------------------------------------------------------------ */

export const AI_RECOMMEND_LIMITS = {
  query: { min: 1, max: 200 },
  topN: 3,
} as const;

export const AiRecommendProviderName = {
  RULE: 'rule',
  CLAUDE: 'claude',
  OPENAI: 'openai',
} as const;
export type AiRecommendProviderName =
  (typeof AiRecommendProviderName)[keyof typeof AiRecommendProviderName];

/** 访客提交的自然语言需求，预算单位固定为分（与车型价格一致）。 */
export interface AiRecommendRequest {
  query: string;
  budgetMinCents?: number;
  budgetMaxCents?: number;
}

/* ------------------------------------------------------------------ *
 * US-AI-02 推荐理由展示
 * ------------------------------------------------------------------ */

/**
 * 推荐理由的四个维度。前台按 `AI_RECOMMEND_REASON_ORDER` 渲染，
 * 服务端缺哪一维（该车型没有对应参数）就不下发哪一维，由前台占位。
 */
export const AiReasonDimension = {
  POWER: 'power',
  CONSUMPTION: 'consumption',
  SPACE: 'space',
  PRICE: 'price',
} as const;
export type AiReasonDimension = (typeof AiReasonDimension)[keyof typeof AiReasonDimension];

/** 标签文案随维度固定，避免前端各写一套中文。 */
export const AI_RECOMMEND_REASON_LABEL: Record<AiReasonDimension, string> = {
  power: '动力',
  consumption: '能耗',
  space: '空间',
  price: '价格',
};

/** 固定展示顺序：动力 → 能耗 → 空间 → 价格。 */
export const AI_RECOMMEND_REASON_ORDER: readonly AiReasonDimension[] = [
  AiReasonDimension.POWER,
  AiReasonDimension.CONSUMPTION,
  AiReasonDimension.SPACE,
  AiReasonDimension.PRICE,
];

export interface AiRecommendReason {
  dimension: AiReasonDimension;
  /** 与 dimension 对应的短标签，取值见 `AI_RECOMMEND_REASON_LABEL`。 */
  label: string;
  /** 一句话依据，数字全部取自车型参数或价格字段，不虚构。 */
  detail: string;
  /** 该维度的匹配度 0-100，用于标签强弱着色。 */
  score: number;
}

export interface AiRecommendItem {
  car: CarSummary;
  /** 0-100 的匹配度，仅用于排序与展示，不对外承诺语义精度。 */
  score: number;
  /**
   * 推荐理由，最多 4 条、顺序与 `AI_RECOMMEND_REASON_ORDER` 一致。
   * 车型缺参数时该维度直接缺失（不是空字符串），前台按维度占位。
   */
  reasons?: AiRecommendReason[];
}

export interface AiRecommendResponse {
  items: AiRecommendItem[];
  /** 面向访客的一句话结论；无匹配时如实说明原因（PRD：AI 不虚构数据）。 */
  message: string;
  /** 主思路超时或失败、退回本地规则时为 true。 */
  degraded: boolean;
  provider: AiRecommendProviderName;
}

/* ------------------------------------------------------------------ *
 * US-AI-03 推荐结果追问
 * ------------------------------------------------------------------ */

export const AI_FOLLOWUP_LIMITS = {
  message: { min: 1, max: 200 },
  /** 最近 5 轮，一轮含 user 与 assistant 两条消息。 */
  historyMessages: 10,
} as const;

export const AiConversationRole = {
  USER: 'user',
  ASSISTANT: 'assistant',
} as const;
export type AiConversationRole = (typeof AiConversationRole)[keyof typeof AiConversationRole];

export interface AiConversationTurn {
  role: AiConversationRole;
  content: string;
}

export interface AiFollowupRequest {
  message: string;
  conversationId?: string;
  history: AiConversationTurn[];
}

export interface AiFollowupResponse extends AiRecommendResponse {
  conversationId: string;
}

/** 前端持久化的完整消息；推荐卡片挂在 assistant 消息上。 */
export interface AiConversationMessage extends AiConversationTurn {
  id: string;
  createdAt: string;
  recommendations?: AiRecommendItem[];
  degraded?: boolean;
}

/**
 * 看板指标。`totalVisits` 语义固定为区间内 PV 合计，
 * `uniqueVisitors` 是同一区间去重后的访客数（UV），两者不能相加。
 */
export interface DashboardMetrics {
  range?: DashboardRange;
  periodStart: string;
  periodEnd: string;
  totalVisits: number;
  uniqueVisitors?: number;
  aiUsageCount: number;
  comparisonCount: number;
  activityImpressions: number;
  /** 按天排列的趋势数据，长度与区间天数一致。 */
  trend?: DashboardTrendPoint[];
  /** 热门车型按浏览量倒序，最多 10 条（PRD 3.2.5「热门车型 TOP」）。 */
  popularCars: DashboardPopularCar[];
  /** 环比基数；老接口没有这段，前端就不显示环比。 */
  comparison?: DashboardComparison;
}
