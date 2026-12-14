import { AdminRole } from '@tuyue/contracts';
import { describe, expect, it } from 'vitest';
import { buildNavGroups } from '../src/layouts/nav';

const pathsOf = (role: AdminRole | null) =>
  buildNavGroups(role).flatMap((group) => group.items.map((item) => item.path));

const EDITOR_PATHS = ['/dashboard', '/cars', '/cars/publish', '/activities', '/dealers'];

describe('buildNavGroups', () => {
  it('编辑角色：三组、无审核与系统菜单', () => {
    const groups = buildNavGroups(AdminRole.EDITOR);
    expect(groups.map((group) => group.title)).toEqual(['概览', '内容管理', '门店']);
    expect(pathsOf(AdminRole.EDITOR)).toEqual(EDITOR_PATHS);
  });

  it('审核角色增加内容审核，仍无系统菜单', () => {
    expect(pathsOf(AdminRole.REVIEWER)).toContain('/reviews');
    expect(pathsOf(AdminRole.REVIEWER)).not.toContain('/admins');
    expect(pathsOf(AdminRole.REVIEWER)).not.toContain('/configs');
  });

  it('超管看到全部 8 个菜单', () => {
    expect(pathsOf(AdminRole.SUPER_ADMIN)).toEqual([
      '/dashboard',
      '/cars',
      '/cars/publish',
      '/reviews',
      '/activities',
      '/dealers',
      '/configs',
      '/admins',
    ]);
    expect(buildNavGroups(AdminRole.SUPER_ADMIN).map((group) => group.title)).toEqual([
      '概览',
      '内容管理',
      '门店',
      '系统',
    ]);
  });

  it('无角色按最小权限处理', () => {
    expect(pathsOf(null)).toEqual(EDITOR_PATHS);
  });
});
