import { AdminRole } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { buildQuickActions } from '../src/features/dashboard/quick-actions';

describe('buildQuickActions', () => {
  it('编辑角色没有内容审核入口', () => {
    expect(buildQuickActions(AdminRole.EDITOR).map((action) => action.label)).toEqual([
      '新增车型',
      '车型上下架',
      '活动管理',
    ]);
  });

  it('审核与超管有内容审核入口，共 4 项', () => {
    for (const role of [AdminRole.REVIEWER, AdminRole.SUPER_ADMIN]) {
      const actions = buildQuickActions(role);
      expect(actions.map((action) => action.label)).toEqual([
        '新增车型',
        '车型上下架',
        '内容审核',
        '活动管理',
      ]);
      expect(actions.find((action) => action.label === '内容审核')?.to).toBe('/reviews');
    }
  });

  it('无角色按最小权限处理', () => {
    expect(buildQuickActions(null).map((action) => action.to)).toEqual([
      '/cars',
      '/cars/publish',
      '/activities',
    ]);
  });
});
