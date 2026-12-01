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
  Query,
} from '@nestjs/common';
import {
  AppConfigType,
  validateAppConfig,
  type AppConfigInput,
  type AppConfigItem,
} from '@tuyue/contracts';
import { assertAdminPermission } from './admin-access.js';
import type { AdminPrincipal } from './auth/admin-auth.guard.js';
import { CurrentAdmin } from './auth/current-admin.js';
import { ConfigStore } from './config-store.js';

function configNotFound(): NotFoundException {
  return new NotFoundException({ code: 'CONFIG_NOT_FOUND', message: '配置项不存在' });
}

function validateConfigInput(input: AppConfigInput): void {
  const errors = validateAppConfig(input);
  if (errors.length > 0) {
    throw new BadRequestException({
      code: 'CONFIG_VALIDATION_FAILED',
      message: errors[0]?.message ?? '配置项校验未通过',
      details: errors,
    });
  }
}

function parseType(raw: unknown): AppConfigType | undefined {
  if (raw === undefined || raw === '') return undefined;
  const value = String(raw);
  if (!Object.values(AppConfigType).includes(value as AppConfigType)) {
    throw new BadRequestException({
      code: 'CONFIG_TYPE_INVALID',
      message: '配置类型无效，可选：color / interior / package',
    });
  }
  return value as AppConfigType;
}

/**
 * 后台配置项维护（US-ADM-12）。
 *
 * 维护颜色 / 内饰 / 配置包三类配置，仅超级管理员可操作（admin:manage）。
 * 前台读取接口 `GET /v1/configs` 不在此鉴权范围内（面向访客，供 US-CFG-01 使用）。
 */
@Controller('v1/admin/configs')
export class AdminConfigController {
  constructor(@Inject(ConfigStore) private readonly store: ConfigStore) {}

  @Get()
  listConfigs(@Query('type') typeRaw?: unknown): AppConfigItem[] {
    return this.store.list(parseType(typeRaw));
  }

  @Get(':id')
  getConfig(@Param('id') id: string): AppConfigItem {
    const item = this.store.find(id);
    if (!item) throw configNotFound();
    return item;
  }

  @Post()
  createConfig(
    @Body() input: AppConfigInput,
    @CurrentAdmin() admin: AdminPrincipal,
  ): AppConfigItem {
    assertAdminPermission(admin.role, 'admin:manage');
    validateConfigInput(input);
    return this.store.create(input);
  }

  @Put(':id')
  updateConfig(
    @Param('id') id: string,
    @Body() input: AppConfigInput,
    @CurrentAdmin() admin: AdminPrincipal,
  ): AppConfigItem {
    assertAdminPermission(admin.role, 'admin:manage');
    validateConfigInput(input);
    const item = this.store.update(id, input);
    if (!item) throw configNotFound();
    return item;
  }

  @Delete(':id')
  removeConfig(@Param('id') id: string, @CurrentAdmin() admin: AdminPrincipal): { id: string } {
    assertAdminPermission(admin.role, 'admin:manage');
    if (!this.store.remove(id)) throw configNotFound();
    return { id };
  }
}

/**
 * 前台配置读取（访客端，供 US-CFG-01 在线选配器）。
 * 价格修改后前台立即生效——直接读取内存存储的实时价格。
 */
@Controller('v1/configs')
export class PublicConfigController {
  constructor(@Inject(ConfigStore) private readonly store: ConfigStore) {}

  @Get()
  listConfigs(@Query('type') typeRaw?: unknown): AppConfigItem[] {
    return this.store.list(parseType(typeRaw));
  }
}
