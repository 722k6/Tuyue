import { AdminRole } from '@tuyue/contracts';

export interface QuickAction {
  label: string;
  description: string;
  to: string;
}

export function buildQuickActions(role: AdminRole | null): QuickAction[] {
  const canReview = role === AdminRole.REVIEWER || role === AdminRole.SUPER_ADMIN;
  return [
    { label: '新增车型', description: '录入新车型与基础信息', to: '/cars' },
    { label: '车型上下架', description: '调整在售状态与推荐位', to: '/cars/publish' },
    ...(canReview
      ? [{ label: '内容审核', description: '处理待审核车型内容', to: '/reviews' }]
      : []),
    { label: '活动管理', description: '配置运营活动与首页轮播', to: '/activities' },
  ];
}
