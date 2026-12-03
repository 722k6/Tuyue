import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  resolveActivityStatus,
  type ActivityAdminView,
  type ActivityDraftInput,
} from '@tuyue/contracts';
import { assertAdminPermission } from '../admin-access.js';
import type { AdminPrincipal } from '../auth/admin-auth.guard.js';
import { CurrentAdmin } from '../auth/current-admin.js';
import { ActivityStore } from './activity-store.js';

function activityNotFound(): NotFoundException {
  return new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: '活动不存在' });
}

/**
 * 后台活动管理（US-ADM-30）。
 *
 * 编辑角色（content:edit）即可维护活动；列表按当前时间附带 upcoming/ongoing/ended 状态。
 */
@Controller('v1/admin/activities')
export class ActivitiesAdminController {
  constructor(@Inject(ActivityStore) private readonly store: ActivityStore) {}

  @Get()
  list(@CurrentAdmin() admin: AdminPrincipal): ActivityAdminView[] {
    assertAdminPermission(admin.role, 'content:edit');
    return this.store.list().map((activity) => ({
      ...activity,
      status: resolveActivityStatus(activity),
    }));
  }

  @Post()
  create(
    @Body() input: ActivityDraftInput,
    @CurrentAdmin() admin: AdminPrincipal,
  ): ActivityAdminView {
    assertAdminPermission(admin.role, 'content:edit');
    const activity = this.store.create(input);
    return { ...activity, status: resolveActivityStatus(activity) };
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() input: ActivityDraftInput,
    @CurrentAdmin() admin: AdminPrincipal,
  ): ActivityAdminView {
    assertAdminPermission(admin.role, 'content:edit');
    const activity = this.store.update(id, input);
    if (!activity) throw activityNotFound();
    return { ...activity, status: resolveActivityStatus(activity) };
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentAdmin() admin: AdminPrincipal): { id: string } {
    assertAdminPermission(admin.role, 'content:edit');
    if (!this.store.remove(id)) throw activityNotFound();
    return { id };
  }
}
