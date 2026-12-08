import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AdminRole, type AuthUser, type PermissionCode } from '@tuyue/contracts';
import { hashSync } from 'bcryptjs';

const BCRYPT_ROUNDS = 10;

const ROLE_PERMISSIONS: Record<AdminRole, PermissionCode[]> = {
  editor: ['content:edit'],
  reviewer: ['content:review', 'content:publish'],
  super_admin: ['content:edit', 'content:review', 'content:publish', 'admin:manage'],
};

interface SeedAccount {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  password: string;
}

/**
 * 演示账号。真实项目从数据库读取，这里用内存种子代替；
 * 明文密码只在种子声明里出现一次，存储与比对都走 BCrypt 哈希。
 */
const SEED_ACCOUNTS: SeedAccount[] = [
  {
    id: 'admin-1',
    username: 'admin',
    displayName: '超级管理员',
    role: AdminRole.SUPER_ADMIN,
    password: 'Admin@123',
  },
  {
    id: 'admin-2',
    username: 'editor',
    displayName: '内容编辑',
    role: AdminRole.EDITOR,
    password: 'Editor@123',
  },
  {
    id: 'admin-3',
    username: 'reviewer',
    displayName: '内容审核',
    role: AdminRole.REVIEWER,
    password: 'Reviewer@123',
  },
];

export interface AdminAccount {
  user: AuthUser;
  passwordHash: string;
}

export const adminAccounts: AdminAccount[] = SEED_ACCOUNTS.map(({ password, ...user }) => ({
  user: { ...user, permissions: ROLE_PERMISSIONS[user.role] },
  passwordHash: hashSync(password, BCRYPT_ROUNDS),
}));

/**
 * 账号不存在时也拿它跑一次 BCrypt 比对，
 * 让「账号不存在」和「密码错误」耗时接近，避免通过响应时间探测账号。
 */
export const DUMMY_PASSWORD_HASH = hashSync('tuyue-dummy-password', BCRYPT_ROUNDS);

export const ADMIN_PASSWORD_MIN_LENGTH = 8;

export interface CreateAdminAccountInput {
  username: string;
  password: string;
  role: AdminRole;
  displayName?: string;
}

function isStrongPassword(value: string): boolean {
  return (
    value.length >= ADMIN_PASSWORD_MIN_LENGTH && /[A-Za-z]/.test(value) && /[0-9]/.test(value)
  );
}

/**
 * 创建管理员账号（US-ADM-01）。
 *
 * 用户名唯一、密码强度、角色合法性在此集中校验；存储只保存 BCrypt 哈希，
 * 明文密码不落库。校验错误带 field details，供前端逐项回显。
 */
export function createAdminAccount(input: CreateAdminAccountInput): AuthUser {
  const username = typeof input?.username === 'string' ? input.username.trim() : '';
  const password = typeof input?.password === 'string' ? input.password : '';
  const role = input?.role;

  if (!username) {
    throw new BadRequestException({
      code: 'ADMIN_USERNAME_REQUIRED',
      message: '请输入用户名',
      details: [{ field: 'username', message: '用户名不能为空' }],
    });
  }
  if (!role || !Object.values(AdminRole).includes(role)) {
    throw new BadRequestException({
      code: 'ADMIN_ROLE_INVALID',
      message: '请选择有效的角色',
      details: [{ field: 'role', message: '角色取值无效' }],
    });
  }
  if (!isStrongPassword(password)) {
    throw new BadRequestException({
      code: 'ADMIN_PASSWORD_WEAK',
      message: `密码至少 ${ADMIN_PASSWORD_MIN_LENGTH} 位且需同时包含字母和数字`,
      details: [{ field: 'password', message: '密码强度不足' }],
    });
  }
  if (adminAccounts.some((account) => account.user.username === username)) {
    throw new ConflictException({
      code: 'ADMIN_USERNAME_TAKEN',
      message: '用户名已存在',
      details: [{ field: 'username', message: '用户名已存在' }],
    });
  }

  const user: AuthUser = {
    id: randomUUID(),
    username,
    displayName: input.displayName?.trim() || username,
    role,
    permissions: [...ROLE_PERMISSIONS[role]],
  };
  adminAccounts.push({ user, passwordHash: hashSync(password, BCRYPT_ROUNDS) });
  return user;
}
