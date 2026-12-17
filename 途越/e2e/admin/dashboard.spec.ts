import { expect, test } from '@playwright/test';
import { loginAs } from '../support/admin-session';
import { waitForApiReady } from '../support/wait-for-api';

interface DashboardPayload {
  success: boolean;
  data: {
    totalVisits: number;
    aiUsageCount: number;
    comparisonCount: number;
    activityImpressions: number;
    popularCars: Array<{ carId: string; views: number }>;
  };
}

const EXPECTED_KPI_LABELS = ['总访问量', 'AI 使用次数', '车型对比次数', '活动曝光'];

test.describe('CMS 数据看板', () => {
  test.beforeEach(async ({ page, request }) => {
    await waitForApiReady(request);
    // US-SYS-02 起后台路由需要登录态
    await loginAs(page);
  });

  test('渲染 4 个 KPI 与热门车型列表', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page.getByRole('heading', { level: 1, name: '数据看板' })).toBeVisible();

    const kpiCards = page.locator('.kpi-card');
    await expect(kpiCards).toHaveCount(EXPECTED_KPI_LABELS.length);

    for (const [index, label] of EXPECTED_KPI_LABELS.entries()) {
      await expect(kpiCards.nth(index).locator('.kpi-card__label')).toHaveText(label);
      await expect(kpiCards.nth(index).locator('.kpi-card__value')).toHaveText(/^[\d,]+$/);
    }

    await expect(page.getByRole('heading', { level: 2, name: '热门车型' })).toBeVisible();
    await expect(page.locator('.popular-list li').first()).toBeVisible();
  });

  test('KPI 数值与 /v1/analytics/dashboard 返回一致', async ({ page }) => {
    // 登录成功后会先跳一次 /dashboard，看板这时已经请求过接口；测试里再 goto 一次，
    // 浏览器会把上一份响应体丢掉，`response.json()` 就会报
    // "Response body is not available for a response that was navigated away from"。
    // 所以在拦截层把 JSON 读出来，不依赖某一次具体响应的生命周期。
    const captured: { body: DashboardPayload | null } = { body: null };
    await page.route('**/v1/analytics/dashboard**', async (route) => {
      const response = await route.fetch();
      captured.body = (await response.json()) as DashboardPayload;
      await route.fulfill({ response });
    });

    await page.goto('/dashboard');
    await expect.poll(() => captured.body).not.toBeNull();

    const body = captured.body!;
    expect(body.success).toBe(true);

    const totalVisits = page.locator('.kpi-card').first().locator('.kpi-card__value');
    await expect(totalVisits).toHaveText(body.data.totalVisits.toLocaleString('zh-CN'));

    await expect(page.locator('.popular-list li')).toHaveCount(body.data.popularCars.length);
  });

  test('切换统计区间会重新按 range 请求，趋势图点数跟着变', async ({ page }) => {
    const requestedRanges: string[] = [];
    await page.route('**/v1/analytics/dashboard**', async (route) => {
      requestedRanges.push(new URL(route.request().url()).searchParams.get('range') ?? '');
      await route.continue();
    });

    await page.goto('/dashboard');
    await expect(page.locator('.trend-chart__dots circle')).toHaveCount(7);

    // Element Plus 的 radio-button 把原生 input 藏在 label 里，点可见的 label 更稳
    await page.locator('.el-radio-button', { hasText: '近 30 天' }).click();

    await expect(page.locator('.trend-chart__dots circle')).toHaveCount(30);
    expect(requestedRanges).toContain('30d');

    await page.locator('.el-radio-button', { hasText: '近 7 天' }).click();
    await expect(page.locator('.trend-chart__dots circle')).toHaveCount(7);
  });

  test('访问量卡片给出 UV 与人均访问次数，不重复 C 位的 PV', async ({ page }) => {
    await page.goto('/dashboard');

    const visitsCard = page.locator('.kpi-card').first();
    const sub = visitsCard.locator('.kpi-card__sub');
    await expect(sub).toBeVisible();
    // PV 就是卡片的 C 位数值，副行再写一遍 PV 属于同数字重复展示
    await expect(sub).toHaveText(/UV [\d,]+ · 人均 [\d.]+ 次访问/);
    await expect(sub).not.toContainText('PV');
  });

  test('每张 KPI 卡都给出环比，缺基数时不编数字', async ({ page }) => {
    await page.goto('/dashboard');

    const deltas = page.locator('.kpi-card__delta');
    await expect(deltas).toHaveCount(EXPECTED_KPI_LABELS.length);

    const count = await deltas.count();
    for (let index = 0; index < count; index += 1) {
      await expect(deltas.nth(index)).toHaveText(/^(?:[↑↓] \d+\.\d%|持平|—)$/);
      // 悬停给出对照窗口，避免只看到一个孤立百分比
      await expect(deltas.nth(index)).toHaveAttribute('title', /较 20\d{2}-\d{2}-\d{2}/);
    }

    // 上一周期与本周期口径一致，四项指标不可能百分比完全相同
    const texts = await deltas.allInnerTexts();
    expect(new Set(texts).size).toBeGreaterThan(1);
  });

  test('鼠标移到趋势图上给出当日 PV / UV', async ({ page }) => {
    await page.goto('/dashboard');

    const tooltip = page.locator('.trend-chart__tooltip');
    await expect(tooltip).toHaveCount(0);

    const svg = page.locator('.trend-chart__svg');
    // 内容区不再限宽后图表更高，1280×720 下中心点可能落在视口外，
    // 鼠标移出视口不会触发 pointermove；先滚到可见再取坐标悬停（issue #100）
    await svg.scrollIntoViewIfNeeded();
    const box = await svg.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.move(box!.x + box!.width * 0.5, box!.y + box!.height * 0.5);
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(/PV\s?[\d,]+/);
    await expect(tooltip).toContainText(/UV\s?[\d,]+/);
    // 竖直准线只有 0 宽，Playwright 会判成 hidden，所以按数量与两个高亮点断言
    await expect(page.locator('.trend-chart__crosshair')).toHaveCount(1);
    await expect(page.locator('.trend-chart__focus')).toHaveCount(2);

    await page.mouse.move(box!.x - 20, box!.y - 20);
    await expect(tooltip).toHaveCount(0);
    await expect(page.locator('.trend-chart__hover')).toHaveCount(0);
  });
});
