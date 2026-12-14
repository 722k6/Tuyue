import { AdminRole } from '@tuyue/contracts';

export interface NavItem {
  path: string;
  label: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export function buildNavGroups(role: AdminRole | null): NavGroup[] {
  const canReview = role === AdminRole.REVIEWER || role === AdminRole.SUPER_ADMIN;
  const groups: NavGroup[] = [
    { title: '概览', items: [{ path: '/dashboard', label: '数据看板' }] },
    {
      title: '内容管理',
      items: [
        { path: '/cars', label: '车型管理' },
        { path: '/cars/publish', label: '车型上下架' },
        ...(canReview ? [{ path: '/reviews', label: '内容审核' }] : []),
        { path: '/activities', label: '活动管理' },
      ],
    },
    { title: '门店', items: [{ path: '/dealers', label: '门店维护' }] },
  ];
  if (role === AdminRole.SUPER_ADMIN) {
    groups.push({
      title: '系统',
      items: [
        { path: '/configs', label: '配置项维护' },
        { path: '/admins', label: '管理员' },
      ],
    });
  }
  return groups;
}
