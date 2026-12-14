<script setup lang="ts">
import { ApiRequestError, configsApi, resolveAssetUrl } from '../../api';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  APP_CONFIG_TYPE_LABEL,
  AppConfigType,
  type AppConfigInput,
  type AppConfigItem,
} from '@tuyue/contracts';
import { computed, onMounted, reactive, ref } from 'vue';

const TYPE_OPTIONS = Object.values(AppConfigType).map((value) => ({
  value,
  label: APP_CONFIG_TYPE_LABEL[value],
}));

const items = ref<AppConfigItem[]>([]);
const loading = ref(false);
const activeType = ref<AppConfigType>(AppConfigType.COLOR);

const dialogVisible = ref(false);
const editingId = ref<string | null>(null);
const saving = ref(false);

const emptyForm = (): AppConfigInput => ({
  type: AppConfigType.COLOR,
  name: '',
  priceCents: 0,
  sortOrder: 0,
});

const form = reactive<AppConfigInput>(emptyForm());

// 价格以「元」为单位输入，提交时换算为「分」；编辑回显时反向换算。
const priceYuan = ref(0);

const filteredItems = computed(() => items.value.filter((item) => item.type === activeType.value));

async function load(): Promise<void> {
  loading.value = true;
  try {
    items.value = await configsApi.list();
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '配置列表加载失败');
  } finally {
    loading.value = false;
  }
}

function switchType(type: AppConfigType): void {
  activeType.value = type;
}

function formatPrice(cents: number): string {
  return `¥${(cents / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`;
}

function openCreate(): void {
  editingId.value = null;
  Object.assign(form, emptyForm(), { type: activeType.value });
  priceYuan.value = 0;
  dialogVisible.value = true;
}

function openEdit(item: AppConfigItem): void {
  editingId.value = item.id;
  Object.assign(form, {
    type: item.type,
    name: item.name,
    priceCents: item.priceCents,
    previewImageUrl: item.previewImageUrl ?? '',
    sortOrder: item.sortOrder,
  });
  priceYuan.value = item.priceCents / 100;
  dialogVisible.value = true;
}

async function save(): Promise<void> {
  saving.value = true;
  try {
    const payload: AppConfigInput = {
      type: form.type,
      name: form.name.trim(),
      priceCents: Math.round(priceYuan.value * 100),
      sortOrder: form.sortOrder ?? 0,
      ...(form.previewImageUrl?.trim() ? { previewImageUrl: form.previewImageUrl.trim() } : {}),
    };
    if (editingId.value) {
      await configsApi.update(editingId.value, payload);
      ElMessage.success('配置项已更新');
    } else {
      await configsApi.create(payload);
      ElMessage.success('配置项已新增');
    }
    dialogVisible.value = false;
    await load();
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '保存失败');
  } finally {
    saving.value = false;
  }
}

async function remove(item: AppConfigItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除配置「${item.name}」吗？`, '删除确认', {
      type: 'warning',
    });
  } catch {
    return;
  }
  try {
    await configsApi.remove(item.id);
    ElMessage.success('配置项已删除');
    await load();
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '删除失败');
  }
}

onMounted(() => {
  void load();
});
</script>

<template>
  <section>
    <div class="page-head">
      <h1>配置项维护</h1>
      <el-button type="primary" @click="openCreate">新增配置项</el-button>
    </div>

    <p class="page-tip">维护车身颜色、内饰、配置包三类配置；价格修改后前台选配立即生效。</p>

    <el-tabs v-model="activeType" @tab-change="switchType">
      <el-tab-pane
        v-for="option in TYPE_OPTIONS"
        :key="option.value"
        :label="option.label"
        :name="option.value"
      />
    </el-tabs>

    <p v-if="loading">加载中…</p>

    <el-empty v-else-if="filteredItems.length === 0" description="暂无配置项，点击右上角新增" />

    <el-table v-else :data="filteredItems" border>
      <el-table-column prop="name" label="名称" min-width="140" />
      <el-table-column label="价格" width="140">
        <template #default="{ row }">{{ formatPrice(row.priceCents) }}</template>
      </el-table-column>
      <el-table-column label="预览图" width="120">
        <template #default="{ row }">
          <el-image
            v-if="row.previewImageUrl"
            :src="resolveAssetUrl(row.previewImageUrl)"
            fit="cover"
            class="preview-thumb"
          />
          <span v-else class="muted">无</span>
        </template>
      </el-table-column>
      <el-table-column prop="sortOrder" label="排序" width="80" />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑配置项' : '新增配置项'"
      width="520px"
    >
      <el-form label-width="96px">
        <el-form-item label="类型" required>
          <el-select v-model="form.type" :disabled="Boolean(editingId)" class="full">
            <el-option
              v-for="option in TYPE_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.name" maxlength="20" placeholder="配置项名称" />
        </el-form-item>
        <el-form-item label="价格（元）" required>
          <el-input-number v-model="priceYuan" :min="0" :step="100" :precision="2" class="full" />
        </el-form-item>
        <el-form-item label="预览图">
          <el-input v-model="form.previewImageUrl" placeholder="预览图 URL（可选）" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sortOrder" :min="0" :step="1" class="full" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.page-tip {
  color: var(--color-ink-muted);
  font-size: 13px;
  margin: 4px 0 12px;
}
.preview-thumb {
  width: 56px;
  height: 40px;
  border-radius: 4px;
}
.muted {
  color: var(--color-neutral-400);
}
.full {
  width: 100%;
}
</style>
