import { Body, Controller, Get, Post } from '@nestjs/common';
import type { AuthUser, CreateAdminUserRequest } from '@tuyue/contracts';
import { assertAdminPermission } from '../admin-access.js';
import { adminAccounts, createAdminAccount } from './accounts.js';
import type { AdminPrincipal } from './admin-auth.guard.js';
import { CurrentAdmin } from './current-admin.js';

/**
 * 管理员账号管理（US-ADM-01）。
 *
 * 仅超级管理员（admin:manage）可操作；角色一律取自 JWT 解析出的 AdminPrincipal。
 * 响应只暴露账号视图（AuthUser），绝不返回密码哈希。
 */
@Controller('v1/admin/users')
export class AdminUsersController {
  @Get()
  listUsers(@CurrentAdmin() admin: AdminPrincipal): AuthUser[] {
    assertAdminPermission(admin.role, 'admin:manage');
    return adminAccounts.map((account) => account.user);
  }

  @Post()
  createUser(
    @Body() input: CreateAdminUserRequest,
    @CurrentAdmin() admin: AdminPrincipal,
  ): AuthUser {
    assertAdminPermission(admin.role, 'admin:manage');
    return createAdminAccount(input);
  }
}
