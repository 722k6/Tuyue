import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import {
  ACTIVITY_LIMITS,
  BANNER_IMAGE_TYPES,
  resolveActivityStatus,
  type ActivityAdminView,
  type ActivityDraftInput,
  type BannerImageUploadResponse,
} from '@tuyue/contracts';
import { assertAdminPermission } from '../admin-access.js';
import type { AdminPrincipal } from '../auth/admin-auth.guard.js';
import { CurrentAdmin } from '../auth/current-admin.js';
import { buildStoredFilename, toPublicUrl, uploadDir } from '../cars/image-storage.js';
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

  @Post('banner-image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDir,
        filename: (_request, file, callback) =>
          callback(null, buildStoredFilename(file.originalname)),
      }),
      limits: { fileSize: ACTIVITY_LIMITS.bannerImageBytes, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!(BANNER_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) {
          callback(
            new BadRequestException({
              code: 'BANNER_IMAGE_TYPE_UNSUPPORTED',
              message: 'banner 仅支持 JPG、PNG、WebP 格式',
            }),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  uploadBannerImage(
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentAdmin() admin: AdminPrincipal,
  ): BannerImageUploadResponse {
    assertAdminPermission(admin.role, 'content:edit');
    if (!file) {
      throw new BadRequestException({
        code: 'BANNER_IMAGE_REQUIRED',
        message: '请选择 banner 图片',
      });
    }
    return { url: toPublicUrl(file.filename) };
  }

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
