import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { waitForApiReady } from '../support/wait-for-api';

interface CarLite {
  id: string;
}

async function firstCarId(request: APIRequestContext): Promise<string> {
  const response = await request.get('/api/v1/cars');
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { data: CarLite[] };
  return body.data[0].id;
}

test.describe('前台在线选配（US-CFG-01）', () => {
  test('勾选配置实时合计，提交后显示服务端核算总价', async ({ page, request }) => {
    await waitForApiReady(request);
    const carId = await firstCarId(request);

    await page.goto(`/cars/${carId}`);
    await expect(page.getByRole('heading', { level: 2, name: '在线选配' })).toBeVisible();

    const liveTotal = page.locator('[data-testid="live-total"]');
    await expect(liveTotal).toHaveText(/万/);
    const before = await liveTotal.innerText();

    const packageGroup = page.getByRole('group', { name: /配置包/ });
    await packageGroup.getByRole('checkbox').first().check();

    await expect(liveTotal).not.toHaveText(before);

    await page.getByRole('button', { name: /提交报价/ }).click();
    await expect(page.locator('[data-testid="server-quote"]')).toContainText(/万/);
  });

  test('移动端选配器可用', async ({ page, request }) => {
    await waitForApiReady(request);
    const carId = await firstCarId(request);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/cars/${carId}`);

    await expect(page.getByRole('heading', { level: 2, name: '在线选配' })).toBeVisible();
    await expect(page.getByRole('group', { name: /配置包/ })).toBeVisible();
  });
});
