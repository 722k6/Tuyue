import {
  AdminRole,
  BodyStyle,
  CarParameterGroup,
  EnergyType,
  PublishStatus,
  type ActivityDto,
  type AuthUser,
  type CarDetail,
  type DashboardMetrics,
  type DealerDto,
} from '@tuyue/contracts';

/**
 * 车型 Mock 数据。
 *
 * 参数刻意做成「同码不同值 + 彼此缺项」的形态：对比表（US-CMP-02）需要真实存在
 * 的并集、差异行和缺失格，才能验证分组对齐与占位符渲染，全部对齐的假数据测不出问题。
 * 第四台 `ty-mpv-001` 让「最多 4 台」的限制在 UI 上可以被真正触发；
 * 第五台 `ty-legacy-001` 初始为已下线状态，供「车型上下架」（US-CAR-13）演示与回归。
 */
export const mockCars: CarDetail[] = [
  {
    id: 'ty-suv-001',
    name: '途越远行',
    series: '远行系列',
    energyType: EnergyType.GASOLINE,
    bodyStyle: BodyStyle.SUV,
    aliases: ['远行 SUV', '远行越野'],
    tagline: '从容应对每一段旅程',
    thumbnailUrl: '/mock/cars/ty-suv-001.webp',
    priceMinCents: 18_990_000,
    priceMaxCents: 23_990_000,
    popularityScore: 96,
    sortWeight: 100,
    recommended: true,
    publishStatus: PublishStatus.PUBLISHED,
    galleryUrls: ['/mock/cars/ty-suv-001-1.webp', '/mock/cars/ty-suv-001-2.webp'],
    images: [
      { id: 'ty-suv-001-img-1', url: '/mock/cars/ty-suv-001-1.webp', isCover: true },
      { id: 'ty-suv-001-img-2', url: '/mock/cars/ty-suv-001-2.webp', isCover: false },
    ],
    description: '稳定的演示车型数据，供前后端并行联调。',
    parameters: [
      { code: 'engine', label: '发动机', value: '2.0T 涡轮增压', group: CarParameterGroup.POWER },
      { code: 'power', label: '最大功率', value: '185', unit: 'kW', group: CarParameterGroup.POWER },
      {
        code: 'torque',
        label: '最大扭矩',
        value: '380',
        unit: 'N·m',
        group: CarParameterGroup.POWER,
      },
      {
        code: 'acceleration',
        label: '零百加速',
        value: '8.1',
        unit: 's',
        group: CarParameterGroup.POWER,
      },
      { code: 'length', label: '车长', value: '4780', unit: 'mm', group: CarParameterGroup.SIZE },
      {
        code: 'wheelbase',
        label: '轴距',
        value: '2820',
        unit: 'mm',
        group: CarParameterGroup.SIZE,
      },
      { code: 'seats', label: '座位数', value: '5', unit: '座', group: CarParameterGroup.SIZE },
      { code: 'airbags', label: '安全气囊', value: '6', unit: '个', group: CarParameterGroup.SAFETY },
      { code: 'adas', label: '辅助驾驶', value: 'L2', group: CarParameterGroup.SAFETY },
      { code: 'screen', label: '中控屏', value: '12.3', unit: '英寸', group: CarParameterGroup.SMART },
      { code: 'ota', label: '整车 OTA', value: '支持', group: CarParameterGroup.SMART },
    ],
    configOptions: [],
    updatedAt: '2026-10-27T00:00:00.000Z',
  },
  {
    id: 'ty-ev-001',
    name: '途越星驰',
    series: '星驰系列',
    energyType: EnergyType.ELECTRIC,
    bodyStyle: BodyStyle.SEDAN,
    aliases: ['星驰 EV', '纯电轿车'],
    tagline: '安静而高效的城市出行',
    thumbnailUrl: '/mock/cars/ty-ev-001.webp',
    priceMinCents: 21_990_000,
    priceMaxCents: 27_990_000,
    popularityScore: 88,
    sortWeight: 60,
    recommended: false,
    publishStatus: PublishStatus.PUBLISHED,
    galleryUrls: ['/mock/cars/ty-ev-001-1.webp', '/mock/cars/ty-ev-001-2.webp'],
    images: [
      { id: 'ty-ev-001-img-1', url: '/mock/cars/ty-ev-001-1.webp', isCover: true },
      { id: 'ty-ev-001-img-2', url: '/mock/cars/ty-ev-001-2.webp', isCover: false },
    ],
    description: '纯电演示车型。',
    parameters: [
      { code: 'motor', label: '驱动电机', value: '后置单电机', group: CarParameterGroup.POWER },
      { code: 'power', label: '最大功率', value: '200', unit: 'kW', group: CarParameterGroup.POWER },
      {
        code: 'torque',
        label: '最大扭矩',
        value: '360',
        unit: 'N·m',
        group: CarParameterGroup.POWER,
      },
      {
        code: 'acceleration',
        label: '零百加速',
        value: '5.9',
        unit: 's',
        group: CarParameterGroup.POWER,
      },
      { code: 'range', label: 'CLTC 续航', value: '620', unit: 'km', group: CarParameterGroup.POWER },
      { code: 'battery', label: '电池容量', value: '78.5', unit: 'kWh', group: CarParameterGroup.POWER },
      { code: 'length', label: '车长', value: '4720', unit: 'mm', group: CarParameterGroup.SIZE },
      {
        code: 'wheelbase',
        label: '轴距',
        value: '2900',
        unit: 'mm',
        group: CarParameterGroup.SIZE,
      },
      { code: 'seats', label: '座位数', value: '5', unit: '座', group: CarParameterGroup.SIZE },
      { code: 'airbags', label: '安全气囊', value: '8', unit: '个', group: CarParameterGroup.SAFETY },
      { code: 'adas', label: '辅助驾驶', value: 'L2+', group: CarParameterGroup.SAFETY },
      { code: 'screen', label: '中控屏', value: '15.6', unit: '英寸', group: CarParameterGroup.SMART },
      { code: 'voice', label: '语音助手', value: '支持', group: CarParameterGroup.SMART },
      { code: 'ota', label: '整车 OTA', value: '支持', group: CarParameterGroup.SMART },
    ],
    configOptions: [],
    updatedAt: '2026-10-27T00:00:00.000Z',
  },
  {
    id: 'ty-hybrid-001',
    name: '途越云境',
    series: '云境系列',
    energyType: EnergyType.HYBRID,
    bodyStyle: BodyStyle.SUV,
    aliases: ['云境混动', '混动 SUV'],
    tagline: '兼顾效率与远途续航',
    thumbnailUrl: '/mock/cars/ty-hybrid-001.webp',
    priceMinCents: 25_990_000,
    priceMaxCents: 31_990_000,
    popularityScore: 92,
    sortWeight: 80,
    recommended: true,
    publishStatus: PublishStatus.PUBLISHED,
    galleryUrls: ['/mock/cars/ty-hybrid-001-1.webp'],
    images: [{ id: 'ty-hybrid-001-img-1', url: '/mock/cars/ty-hybrid-001-1.webp', isCover: true }],
    description: '混动演示车型。',
    parameters: [
      {
        code: 'engine',
        label: '发动机',
        value: '1.5T 混动专用',
        group: CarParameterGroup.POWER,
      },
      {
        code: 'combinedRange',
        label: '综合续航',
        value: '1200',
        unit: 'km',
        group: CarParameterGroup.POWER,
      },
      { code: 'power', label: '最大功率', value: '160', unit: 'kW', group: CarParameterGroup.POWER },
      {
        code: 'acceleration',
        label: '零百加速',
        value: '7.2',
        unit: 's',
        group: CarParameterGroup.POWER,
      },
      { code: 'length', label: '车长', value: '4850', unit: 'mm', group: CarParameterGroup.SIZE },
      {
        code: 'wheelbase',
        label: '轴距',
        value: '2850',
        unit: 'mm',
        group: CarParameterGroup.SIZE,
      },
      { code: 'seats', label: '座位数', value: '6', unit: '座', group: CarParameterGroup.SIZE },
      { code: 'airbags', label: '安全气囊', value: '6', unit: '个', group: CarParameterGroup.SAFETY },
      { code: 'adas', label: '辅助驾驶', value: 'L2', group: CarParameterGroup.SAFETY },
      { code: 'screen', label: '中控屏', value: '14.6', unit: '英寸', group: CarParameterGroup.SMART },
      { code: 'ota', label: '整车 OTA', value: '支持', group: CarParameterGroup.SMART },
    ],
    configOptions: [],
    updatedAt: '2026-10-27T00:00:00.000Z',
  },
  {
    id: 'ty-mpv-001',
    name: '途越瀚途',
    series: '瀚途系列',
    energyType: EnergyType.HYBRID,
    bodyStyle: BodyStyle.MPV,
    aliases: ['瀚途 MPV', '家用 MPV'],
    tagline: '大空间多人出行的移动客厅',
    thumbnailUrl: '/mock/cars/ty-mpv-001.webp',
    priceMinCents: 27_990_000,
    priceMaxCents: 34_990_000,
    popularityScore: 81,
    sortWeight: 40,
    recommended: false,
    publishStatus: PublishStatus.PUBLISHED,
    galleryUrls: ['/mock/cars/ty-mpv-001-1.webp'],
    images: [{ id: 'ty-mpv-001-img-1', url: '/mock/cars/ty-mpv-001-1.webp', isCover: true }],
    description: '七座 MPV 演示车型，用于验证 4 台上限与多车对比。',
    parameters: [
      { code: 'engine', label: '发动机', value: '2.0T 混动', group: CarParameterGroup.POWER },
      {
        code: 'combinedRange',
        label: '综合续航',
        value: '1100',
        unit: 'km',
        group: CarParameterGroup.POWER,
      },
      { code: 'power', label: '最大功率', value: '190', unit: 'kW', group: CarParameterGroup.POWER },
      {
        code: 'acceleration',
        label: '零百加速',
        value: '7.8',
        unit: 's',
        group: CarParameterGroup.POWER,
      },
      { code: 'length', label: '车长', value: '5150', unit: 'mm', group: CarParameterGroup.SIZE },
      {
        code: 'wheelbase',
        label: '轴距',
        value: '3050',
        unit: 'mm',
        group: CarParameterGroup.SIZE,
      },
      { code: 'seats', label: '座位数', value: '7', unit: '座', group: CarParameterGroup.SIZE },
      { code: 'airbags', label: '安全气囊', value: '8', unit: '个', group: CarParameterGroup.SAFETY },
      { code: 'adas', label: '辅助驾驶', value: 'L2+', group: CarParameterGroup.SAFETY },
      { code: 'screen', label: '中控屏', value: '15.6', unit: '英寸', group: CarParameterGroup.SMART },
      { code: 'voice', label: '语音助手', value: '支持', group: CarParameterGroup.SMART },
      { code: 'ota', label: '整车 OTA', value: '支持', group: CarParameterGroup.SMART },
    ],
    configOptions: [],
    updatedAt: '2026-10-27T00:00:00.000Z',
  },
  {
    id: 'ty-legacy-001',
    name: '途越启程',
    series: '启程系列',
    energyType: EnergyType.GASOLINE,
    bodyStyle: BodyStyle.SEDAN,
    aliases: ['启程轿车'],
    tagline: '已停售车型，仅后台可见',
    thumbnailUrl: '/mock/cars/ty-legacy-001.webp',
    priceMinCents: 12_990_000,
    priceMaxCents: 15_990_000,
    popularityScore: 60,
    sortWeight: 20,
    recommended: false,
    publishStatus: PublishStatus.OFFLINE,
    galleryUrls: ['/mock/cars/ty-legacy-001-1.webp'],
    images: [{ id: 'ty-legacy-001-img-1', url: '/mock/cars/ty-legacy-001-1.webp', isCover: true }],
    description: '初始为已下线状态，用于验证「下架车型前台不可见」与「上架后重新出现」。',
    parameters: [
      { code: 'engine', label: '发动机', value: '1.5T 涡轮增压', group: CarParameterGroup.POWER },
      { code: 'power', label: '最大功率', value: '130', unit: 'kW', group: CarParameterGroup.POWER },
      { code: 'length', label: '车长', value: '4600', unit: 'mm', group: CarParameterGroup.SIZE },
      { code: 'seats', label: '座位数', value: '5', unit: '座', group: CarParameterGroup.SIZE },
    ],
    configOptions: [],
    updatedAt: '2026-09-30T00:00:00.000Z',
  },
];

/**
 * 活动固定数据（US-ACT-01）。
 *
 * 覆盖四种需要被验证的形态，缺任何一种对应验收点就测不出来：
 * - `activity-001` 进行中：出现在「进行中」分组，详情页可报名；
 * - `activity-002` 即将开始：出现在「即将开始」分组，分组不能被合并掉；
 * - `activity-003` 已结束：前台列表按「到期自动下架」不展示，但详情页仍可打开，
 *   且必须隐藏报名入口——访客从旧链接进来不该只看到 404；
 * - `activity-004` 未发布：前台完全不可见，详情接口返回 404，避免草稿提前泄露。
 *
 * 时间用相对当天的偏移生成，而不是写死日期：否则种子数据过一阵子就会整体过期，
 * 「进行中」变成「已结束」，用例会莫名其妙地开始失败。
 */
const ACTIVITY_DAY_MS = 24 * 60 * 60 * 1000;
const activityAnchor = Date.now();

function activityIso(offsetDays: number): string {
  return new Date(activityAnchor + offsetDays * ACTIVITY_DAY_MS).toISOString();
}

export const mockActivities: ActivityDto[] = [
  {
    id: 'activity-001',
    name: '秋日探索季',
    coverImageUrl: '/mock/activities/activity-001.webp',
    startsAt: activityIso(-30),
    endsAt: activityIso(45),
    summary: '全系车型深度试驾，到店可领取探索礼盒。',
    published: true,
  },
  {
    id: 'activity-002',
    name: '冬季试驾周',
    coverImageUrl: '/mock/activities/activity-002.webp',
    startsAt: activityIso(14),
    endsAt: activityIso(28),
    summary: '雪地工况试驾预约开放，名额按城市分批释放。',
    published: true,
  },
  {
    id: 'activity-003',
    name: '夏日回馈季',
    coverImageUrl: '/mock/activities/activity-003.webp',
    startsAt: activityIso(-120),
    endsAt: activityIso(-60),
    summary: '已结束的历史活动，用于验证详情页的「已结束」形态。',
    published: true,
  },
  {
    id: 'activity-004',
    name: '内部筹备中活动',
    coverImageUrl: '/mock/activities/activity-004.webp',
    startsAt: activityIso(7),
    endsAt: activityIso(21),
    summary: '尚未发布的草稿活动，前台任何入口都不应出现。',
    published: false,
  },
];

/**
 * 经销商固定数据（US-DLR-01）。
 *
 * 覆盖三种需要被验证的形态：多城市 / 双品牌 / 缺坐标。
 * - 5 个城市：上海、北京、广州、成都、杭州，供「城市」下拉去重后使用
 * - 2 个品牌：途越（全系授权）与途越·新能源（仅新能源授权）
 * - 2 家门店 `longitude/latitude` 为 null：前台必须降级成地址文本，不能把 0,0 打到地图上
 */
export const mockDealers: DealerDto[] = [
  {
    id: 'dealer-sh-001',
    name: '途越上海体验中心',
    city: '上海',
    brand: '途越',
    address: '上海市黄浦区示例路 100 号',
    longitude: 121.4737,
    latitude: 31.2304,
    phone: '400-000-0001',
    businessHours: '09:00-18:00',
  },
  {
    id: 'dealer-sh-002',
    name: '途越上海浦东交付中心',
    city: '上海',
    brand: '途越·新能源',
    address: '上海市浦东新区示例大道 8 号',
    longitude: 121.544,
    latitude: 31.2215,
    phone: '400-000-0011',
    businessHours: '09:00-20:00',
  },
  {
    id: 'dealer-bj-001',
    name: '途越北京体验中心',
    city: '北京',
    brand: '途越',
    address: '北京市朝阳区示例路 200 号',
    longitude: 116.4074,
    latitude: 39.9042,
    phone: '400-000-0002',
    businessHours: '09:00-18:00',
  },
  {
    id: 'dealer-bj-002',
    name: '途越北京朝阳授权店',
    city: '北京',
    brand: '途越',
    address: '北京市朝阳区示例街 66 号 1 层',
    longitude: null,
    latitude: null,
    phone: '400-000-0012',
    businessHours: '10:00-19:00',
  },
  {
    id: 'dealer-gz-001',
    name: '途越广州天河体验中心',
    city: '广州',
    brand: '途越',
    address: '广州市天河区示例路 300 号',
    longitude: 113.3612,
    latitude: 23.1249,
    phone: '400-000-0003',
    businessHours: '09:30-18:30',
  },
  {
    id: 'dealer-cd-001',
    name: '途越成都高新体验中心',
    city: '成都',
    brand: '途越·新能源',
    address: '成都市高新区示例大道 18 号',
    longitude: 104.0657,
    latitude: 30.5728,
    phone: '400-000-0004',
    businessHours: '09:00-18:00',
  },
  {
    id: 'dealer-hz-001',
    name: '途越杭州西湖授权店',
    city: '杭州',
    brand: '途越',
    address: '杭州市西湖区示例路 88 号',
    longitude: 120.13,
    latitude: 30.259,
    phone: '400-000-0005',
    businessHours: '09:00-18:00',
  },
  {
    id: 'dealer-hz-002',
    name: '途越杭州萧山服务点',
    city: '杭州',
    brand: '途越·新能源',
    address: '杭州市萧山区示例路 9 号',
    longitude: null,
    latitude: null,
    phone: '400-000-0013',
    businessHours: '10:00-18:00',
  },
];

export const mockDashboardMetrics: DashboardMetrics = {
  periodStart: '2026-10-27T00:00:00.000Z',
  periodEnd: '2026-11-03T00:00:00.000Z',
  totalVisits: 12_480,
  aiUsageCount: 1_236,
  comparisonCount: 842,
  activityImpressions: 5_310,
  popularCars: [
    { carId: 'ty-suv-001', views: 3_120 },
    { carId: 'ty-ev-001', views: 2_640 },
    { carId: 'ty-hybrid-001', views: 1_850 },
  ],
};

const rolePermissions: Record<AdminRole, AuthUser['permissions']> = {
  editor: ['content:edit'],
  reviewer: ['content:review', 'content:publish'],
  super_admin: ['content:edit', 'content:review', 'content:publish', 'admin:manage'],
};

export const mockAdminUsers: AuthUser[] = Object.values(AdminRole).map((role, index) => ({
  id: `mock-admin-${index + 1}`,
  username: `mock_${role}`,
  displayName: `Mock ${role}`,
  role,
  permissions: rolePermissions[role],
}));

export function findMockAdmin(role: AdminRole): AuthUser {
  return mockAdminUsers.find((user) => user.role === role) ?? mockAdminUsers[0]!;
}
