<script setup lang="ts">
import { ActivityStatus, type ActivityAdminView, type ActivityDraftInput } from '@tuyue/contracts';
import { ElMessage, ElMessageBox } from 'element-plus';
import { onMounted, reactive, ref } from 'vue';
import { ApiRequestError, activitiesApi } from '../../api';

const statusLabels: Record<ActivityStatus, string> = {
  upcoming: '未开始',
  ongoing: '进行中',
  ended: '已结束',
};
const statusTags: Record<ActivityStatus, 'info' | 'success' | 'danger'> = {
  upcoming: 'info',
  ongoing: 'success',
  ended: 'danger',
};

function statusLabel(status: ActivityStatus): string {
  return statusLabels[status] ?? status;
}

function statusTag(status: ActivityStatus): 'info' | 'success' | 'danger' {
  return statusTags[status] ?? 'info';
}

function formatRange(startsAt: string, endsAt: string): string {
  const format = (value: string) => value.slice(0, 10).replace(/-/g, '/');
  return `${format(startsAt)} - ${format(endsAt)}`;
}

const items = ref<ActivityAdminView[]>([]);
const loading = ref(false);
const dialogVisible = ref(false);
const submitting = ref(false);
const uploadingBanner = ref(false);
const editingId = ref<string | null>(null);
const formErrors = reactive<Record<string, string>>({});

const form = reactive({
  name: '',
  coverImageUrl: '',
  startsAt: null as Date | null,
  endsAt: null as Date | null,
  summary: '',
  published: true,
  showOnHomeBanner: false,
  bannerImageUrl: '',
  bannerLink: '/activities',
  bannerOrder: 0,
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

async function loadItems(): Promise<void> {
  loading.value = true;
  try {
    items.value = await activitiesApi.list();
  } catch (error) {
    ElMessage.error(errorMessage(error));
  } finally {
    loading.value = false;
  }
}

function resetForm(): void {
  clearErrors();
  editingId.value = null;
  form.name = '';
  form.coverImageUrl = '';
  form.startsAt = null;
  form.endsAt = null;
  form.summary = '';
  form.published = true;
  form.showOnHomeBanner = false;
  form.bannerImageUrl = '';
  form.bannerLink = '/activities';
  form.bannerOrder = 0;
}

function openCreate(): void {
  resetForm();
  dialogVisible.value = true;
}

function openEdit(row: ActivityAdminView): void {
  resetForm();
  editingId.value = row.id;
  form.name = row.name;
  form.coverImageUrl = row.coverImageUrl;
  form.startsAt = new Date(row.startsAt);
  form.endsAt = new Date(row.endsAt);
  form.summary = row.summary;
  form.published = row.published;
  form.showOnHomeBanner = Boolean(row.showOnHomeBanner);
  form.bannerImageUrl = row.bannerImageUrl ?? '';
  form.bannerLink = row.bannerLink ?? '/activities';
  form.bannerOrder = row.bannerOrder ?? 0;
  dialogVisible.value = true;
}

function buildPayload(): ActivityDraftInput {
  return {
    name: form.name,
    coverImageUrl: form.coverImageUrl,
    startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : '',
    endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : '',
    summary: form.summary,
    published: form.published,
    showOnHomeBanner: form.showOnHomeBanner,
    bannerImageUrl: form.bannerImageUrl,
    bannerLink: form.bannerLink,
    bannerOrder: form.bannerOrder,
  };
}

async function uploadBanner(event: Event): Promise<void> {
  const input = event.target as unknown as { files: File[] | null; value: string };
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  uploadingBanner.value = true;
  try {
    const result = await activitiesApi.uploadBanner(file);
    form.bannerImageUrl = result.url;
    ElMessage.success('banner 图片已上传');
  } catch (error) {
    ElMessage.error(errorMessage(error));
  } finally {
    uploadingBanner.value = false;
  }
}

async function submit(): Promise<void> {
  clearErrors();
  submitting.value = true;
  try {
    const payload = buildPayload();
    if (editingId.value) {
      await activitiesApi.update(editingId.value, payload);
      ElMessage.success('活动已更新');
    } else {
      await activitiesApi.create(payload);
      ElMessage.success('活动已创建');
    }
    dialogVisible.value = false;
    await loadItems();
  } catch (error) {
    if (error instanceof ApiRequestError) applyServerErrors(error.details);
    ElMessage.error(errorMessage(error));
  } finally {
    submitting.value = false;
  }
}

async function remove(row: ActivityAdminView): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认删除活动「${row.name}」？`, '删除活动', { type: 'warning' });
  } catch {
    return;
  }
  try {
    await activitiesApi.remove(row.id);
    ElMessage.success('已删除');
    await loadItems();
  } catch (error) {
    ElMessage.error(errorMessage(error));
  }
}

onMounted(loadItems);
</script>

<template>
  <section class="page">
    <header class="toolbar">
      <div>
        <h2 class="toolbar__title">活动管理</h2>
        <p class="toolbar__hint">到期活动将自动从官网前台下架。</p>
      </div>
      <div class="toolbar__actions">
        <el-button :loading="loading" @click="loadItems">刷新</el-button>
        <el-button type="primary" @click="openCreate">新建活动</el-button>
      </div>
    </header>

    <el-table v-loading="loading" :data="items" border stripe>
      <el-table-column prop="name" label="活动名称" min-width="160" />
      <el-table-column label="时间区间" min-width="200">
        <template #default="{ row }">{{ formatRange(row.startsAt, row.endsAt) }}</template>
      </el-table-column>
      <el-table-column label="状态" min-width="100">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布" min-width="90">
        <template #default="{ row }">
          <el-tag :type="row.published ? 'success' : 'info'">
            {{ row.published ? '已发布' : '未发布' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="首页 banner" min-width="110">
        <template #default="{ row }">
          <el-tag :type="row.showOnHomeBanner ? 'success' : 'info'">
            {{ row.showOnHomeBanner ? `第 ${row.bannerOrder ?? 0} 位` : '不展示' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" min-width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无活动" />
      </template>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑活动' : '新建活动'" width="560px">
      <el-form label-width="96px">
        <el-form-item label="活动名称" required :error="formErrors.name">
          <el-input v-model="form.name" placeholder="2-40 个字符" />
        </el-form-item>
        <el-form-item label="封面图" required :error="formErrors.coverImageUrl">
          <el-input v-model="form.coverImageUrl" placeholder="封面图地址" />
        </el-form-item>
        <el-form-item label="开始时间" required :error="formErrors.startsAt">
          <el-date-picker v-model="form.startsAt" type="datetime" placeholder="选择开始时间" />
        </el-form-item>
        <el-form-item label="结束时间" required :error="formErrors.endsAt">
          <el-date-picker v-model="form.endsAt" type="datetime" placeholder="选择结束时间" />
        </el-form-item>
        <el-form-item label="活动正文" required :error="formErrors.summary">
          <el-input v-model="form.summary" type="textarea" :rows="4" placeholder="活动详情正文" />
        </el-form-item>
        <el-form-item label="立即发布">
          <el-switch v-model="form.published" />
        </el-form-item>
        <el-divider content-position="left">首页 banner</el-divider>
        <el-form-item label="首页展示">
          <el-switch v-model="form.showOnHomeBanner" />
        </el-form-item>
        <template v-if="form.showOnHomeBanner">
          <el-form-item label="banner 图片" :error="formErrors.bannerImageUrl">
            <div class="banner-upload">
              <img v-if="form.bannerImageUrl" :src="form.bannerImageUrl" alt="banner 预览" />
              <label class="banner-upload__button">
                {{ uploadingBanner ? '上传中…' : '选择图片' }}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  :disabled="uploadingBanner"
                  @change="uploadBanner"
                />
              </label>
              <small>支持 JPG、PNG、WebP，最大 5MB</small>
            </div>
          </el-form-item>
          <el-form-item label="跳转链接" :error="formErrors.bannerLink">
            <el-input v-model="form.bannerLink" placeholder="/activities 或 https://..." />
          </el-form-item>
          <el-form-item label="轮播顺序" :error="formErrors.bannerOrder">
            <el-input-number v-model="form.bannerOrder" :min="0" :max="999" />
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">保存</el-button>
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
.banner-upload {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.banner-upload img {
  width: 260px;
  max-height: 110px;
  object-fit: cover;
  border-radius: 8px;
}
.banner-upload__button {
  display: inline-flex;
  padding: 7px 12px;
  border: 1px solid var(--color-line);
  border-radius: 6px;
  color: var(--color-brand);
  cursor: pointer;
}
.banner-upload__button input {
  display: none;
}
.banner-upload small {
  color: var(--color-ink-muted);
}
</style>
