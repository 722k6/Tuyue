<script setup lang="ts">
import { AdminRole, type AuthUser, type CreateAdminUserRequest } from '@tuyue/contracts';
import { ElMessage } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { ApiRequestError, adminUsersApi } from '../../api';

const roleOptions = [
  { value: AdminRole.EDITOR, label: '内容编辑' },
  { value: AdminRole.REVIEWER, label: '内容审核' },
  { value: AdminRole.SUPER_ADMIN, label: '超级管理员' },
] as const;

function roleLabel(role: AdminRole): string {
  return roleOptions.find((option) => option.value === role)?.label ?? role;
}

const users = ref<AuthUser[]>([]);
const loading = ref(false);
const dialogVisible = ref(false);
const submitting = ref(false);
const formErrors = reactive<Record<string, string>>({});

const form = reactive<CreateAdminUserRequest>({
  username: '',
  password: '',
  role: AdminRole.EDITOR,
  displayName: '',
});

function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : '操作失败，请稍后重试';
}

function clearErrors(): void {
  Object.keys(formErrors).forEach((key) => delete formErrors[key]);
}

function applyServerErrors(details: unknown): void {
  if (!Array.isArray(details)) return;
  for (const item of details) {
    if (item && typeof item === 'object' && 'field' in item && 'message' in item) {
      formErrors[String((item as { field: unknown }).field)] = String(
        (item as { message: unknown }).message,
      );
    }
  }
}

async function loadUsers(): Promise<void> {
  loading.value = true;
  try {
    users.value = await adminUsersApi.list();
  } catch (error) {
    ElMessage.error(errorMessage(error));
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  clearErrors();
  form.username = '';
  form.password = '';
  form.displayName = '';
  form.role = AdminRole.EDITOR;
  dialogVisible.value = true;
}

function validate(): boolean {
  clearErrors();
  if (!form.username.trim()) formErrors.username = '请输入用户名';
  const strong =
    form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /[0-9]/.test(form.password);
  if (!strong) formErrors.password = '至少 8 位且需同时包含字母和数字';
  return Object.keys(formErrors).length === 0;
}

async function submit(): Promise<void> {
  if (!validate()) return;
  submitting.value = true;
  try {
    const payload: CreateAdminUserRequest = {
      username: form.username,
      password: form.password,
      role: form.role,
    };
    const displayName = form.displayName?.trim();
    if (displayName) payload.displayName = displayName;
    await adminUsersApi.create(payload);
    ElMessage.success('账号创建成功');
    dialogVisible.value = false;
    await loadUsers();
  } catch (error) {
    if (error instanceof ApiRequestError) applyServerErrors(error.details);
    ElMessage.error(errorMessage(error));
  } finally {
    submitting.value = false;
  }
}

onMounted(loadUsers);
</script>

<template>
  <section class="page">
    <header class="toolbar">
      <div>
        <h2 class="toolbar__title">管理员账号</h2>
        <p class="toolbar__hint">仅超级管理员可创建账号并分配角色。</p>
      </div>
      <div class="toolbar__actions">
        <el-button :loading="loading" @click="loadUsers">刷新</el-button>
        <el-button type="primary" @click="openCreate">新建账号</el-button>
      </div>
    </header>

    <el-table v-loading="loading" :data="users" border stripe>
      <el-table-column prop="displayName" label="显示名称" min-width="140" />
      <el-table-column prop="username" label="登录账号" min-width="140" />
      <el-table-column label="角色" min-width="120">
        <template #default="{ row }">
          <el-tag>{{ roleLabel(row.role) }}</el-tag>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无账号" />
      </template>
    </el-table>

    <el-dialog v-model="dialogVisible" title="新建管理员账号" width="460px">
      <el-form label-width="96px">
        <el-form-item label="登录账号" required :error="formErrors.username">
          <el-input v-model="form.username" placeholder="用于登录的唯一账号" />
        </el-form-item>
        <el-form-item label="显示名称">
          <el-input v-model="form.displayName" placeholder="留空则与登录账号相同" />
        </el-form-item>
        <el-form-item label="初始密码" required :error="formErrors.password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="至少 8 位，含字母和数字"
          />
        </el-form-item>
        <el-form-item label="角色" required :error="formErrors.role">
          <el-select v-model="form.role" placeholder="选择角色">
            <el-option
              v-for="option in roleOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">创建</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.toolbar__title {
  margin: 0;
  font-size: 18px;
}
.toolbar__hint {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-ink-muted);
}
.toolbar__actions {
  display: flex;
  gap: 8px;
}
</style>
