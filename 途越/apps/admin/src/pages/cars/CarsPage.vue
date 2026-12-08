<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  AdminRole,
  CarReviewAction,
  EnergyType,
  PublishStatus,
  type AdminCarSearchItem,
  type CarReviewLog,
  type CarSummary,
} from '@tuyue/contracts';
import { computed, onMounted, ref } from 'vue';
import { ApiRequestError, carsApi, resolveAssetUrl } from '../../api';
import { getAdminRole } from '../../features/admin-session';
import {
  CarReviewApiError,
  fetchReviewLogs,
  submitReview,
} from '../../features/car-review/car-review.api';
import CarFormDialog from './CarFormDialog.vue';
import CarImagesDrawer from './CarImagesDrawer.vue';
import CarParametersDrawer from './CarParametersDrawer.vue';

const ENERGY_LABEL: Record<EnergyType, string> = {
  [EnergyType.GASOLINE]: '燃油',
  [EnergyType.HYBRID]: '混动',
  [EnergyType.ELECTRIC]: '纯电',
};

const STATUS_META: Record<PublishStatus, { label: string; type: 'info' | 'warning' | 'success' }> = {
  [PublishStatus.DRAFT]: { label: '草稿', type: 'info' },
  [PublishStatus.PENDING_REVIEW]: { label: '待审核', type: 'warning' },
  [PublishStatus.PUBLISHED]: { label: '已发布', type: 'success' },
  [PublishStatus.OFFLINE]: { label: '已下线', type: 'info' },
};

const statusOptions = Object.values(PublishStatus);

const cars = ref<AdminCarSearchItem[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');
const status = ref('');
const sortBy = ref<'updatedAt' | 'weight'>('updatedAt');
const sortDirection = ref<'asc' | 'desc'>('desc');
const loading = ref(false);
const formVisible = ref(false);
const formCarId = ref<string | null>(null);
const imagesVisible = ref(false);
const imagesCar = ref<CarSummary | null>(null);
const parametersVisible = ref(false);
const parametersCar = ref<CarSummary | null>(null);
const submittingId = ref<string | null>(null);

// BUG-ADM02-04：编辑需要看到驳回意见，才能知道「为什么被退回、改哪里」。
const logsVisible = ref(false);
const logsLoading = ref(false);
const logsCar = ref<CarSummary | null>(null);
const reviewLogs = ref<CarReviewLog[]>([]);

const REVIEW_ACTION_LABEL: Record<string, string> = {
  [CarReviewAction.SUBMIT]: '提交审核',
  [CarReviewAction.APPROVE]: '审核通过',
  [CarReviewAction.REJECT]: '审核驳回',
};

const role = getAdminRole();
const canSubmitReview = role === AdminRole.EDITOR || role === AdminRole.SUPER_ADMIN;

// 记录「本次真正提交给接口」的筛选条件：输入框改了但还没点查询时，列表仍是上一次的结果，
// 空态文案必须和当前这份数据保持一致，不能读取未生效的输入值。
const appliedKeyword = ref('');
const appliedStatus = ref('');
const hasActiveFilter = computed(() => Boolean(appliedKeyword.value || appliedStatus.value));

const emptyDescription = computed(() => {
  // 只有「无筛选 + 总数 0」才是车型库真的为空；其余空态都是筛选或分页未命中
  if (!hasActiveFilter.value && total.value === 0) {
    return '暂无车型，点击右上角新增';
  }
  return '没有匹配的车型';
});

function formatWan(cents: number): string {
  return (cents / 1_000_000).toFixed(2);
}

function formatPriceRange(minCents: number, maxCents: number): string {
  return `${formatWan(minCents)}-${formatWan(maxCents)} 万`;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function load(): Promise<void> {
  loading.value = true;
  const nextKeyword = keyword.value.trim();
  const nextStatus = status.value;
  try {
    const result = await carsApi.list({
      ...(nextKeyword ? { keyword: nextKeyword } : {}),
      ...(nextStatus ? { status: nextStatus } : {}),
      sortBy: sortBy.value,
      sortDirection: sortDirection.value,
      page: page.value,
      pageSize: pageSize.value,
    });
    cars.value = result.items;
    total.value = result.total;
    // 只在请求成功后更新：请求失败时列表仍是上一次的数据，筛选快照也保持旧值
    appliedKeyword.value = nextKeyword;
    appliedStatus.value = nextStatus;
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '车型列表加载失败');
  } finally {
    loading.value = false;
  }
}

function search(): void {
  page.value = 1;
  void load();
}

function reset(): void {
  keyword.value = '';
  status.value = '';
  page.value = 1;
  void load();
}

function handleSortChange({ prop, order }: { prop: string; order: string | null }): void {
  sortBy.value = prop === 'sortWeight' ? 'weight' : 'updatedAt';
  sortDirection.value = order === 'ascending' ? 'asc' : 'desc';
  page.value = 1;
  void load();
}

async function updateRanking(row: AdminCarSearchItem): Promise<void> {
  try {
    const updated = await carsApi.updateRanking(row.id, {
      sortWeight: row.sortWeight ?? 0,
      recommended: row.recommended ?? false,
      expectedUpdatedAt: row.updatedAt,
    });
    row.updatedAt = updated.updatedAt;
    ElMessage.success('排序设置已保存');
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 409) {
      await ElMessageBox.alert(error.message, '保存冲突', { type: 'warning' });
    } else {
      ElMessage.error(error instanceof ApiRequestError ? error.message : '排序设置保存失败');
    }
    await load();
  }
}

function openCreate(): void {
  formCarId.value = null;
  formVisible.value = true;
}

function openEdit(row: CarSummary): void {
  formCarId.value = row.id;
  formVisible.value = true;
}

function openImages(row: CarSummary): void {
  imagesCar.value = row;
  imagesVisible.value = true;
}

function openParameters(row: CarSummary): void {
  parametersCar.value = row;
  parametersVisible.value = true;
}

async function openLogs(row: CarSummary): Promise<void> {
  logsCar.value = row;
  reviewLogs.value = [];
  logsVisible.value = true;
  logsLoading.value = true;
  try {
    reviewLogs.value = await fetchReviewLogs(row.id);
  } catch (error) {
    ElMessage.error(
      error instanceof CarReviewApiError ? error.message : '审核记录加载失败，请稍后重试',
    );
  } finally {
    logsLoading.value = false;
  }
}

/** 最近一次驳回意见：抽屉顶部与状态列提示共用。 */
const latestReject = computed<CarReviewLog | null>(() => {
  return reviewLogs.value.find((log) => log.action === CarReviewAction.REJECT) ?? null;
});

function canSubmitForReview(row: CarSummary): boolean {
  return (
    canSubmitReview &&
    (row.publishStatus === PublishStatus.DRAFT ||
      row.publishStatus === PublishStatus.OFFLINE)
  );
}

async function submitForReview(row: CarSummary): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `提交后「${row.name}」会进入待审核队列，审核通过才会发布到官网。确认提交？`,
      '提交审核',
      { type: 'info', confirmButtonText: '提交审核', cancelButtonText: '取消' },
    );
  } catch {
    return;
  }

  submittingId.value = row.id;
  try {
    await submitReview(row.id, CarReviewAction.SUBMIT);
    ElMessage.success(`「${row.name}」已提交审核`);
    await load();
  } catch (error) {
    ElMessage.error(
      error instanceof CarReviewApiError ? error.message : '提交审核失败，请稍后重试',
    );
  } finally {
    submittingId.value = null;
  }
}

async function remove(row: CarSummary): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认删除车型「${row.name}」吗？删除后不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' },
    );
  } catch {
    return;
  }
  try {
    await carsApi.remove(row.id);
    ElMessage.success('车型已删除');
    if (cars.value.length === 1 && page.value > 1) page.value -= 1;
    await load();
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '删除失败');
  }
}

onMounted(load);
</script>

<template>
  <section class="cars-page">
    <header class="page-header">
      <h1>车型管理</h1>
      <el-button type="primary" @click="openCreate">新增车型</el-button>
    </header>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        class="keyword"
        placeholder="搜索车型名称 / 系列 / 卖点"
        clearable
        @keyup.enter="search"
      />
      <el-select v-model="status" class="status" placeholder="全部状态" clearable>
        <el-option
          v-for="item in statusOptions"
          :key="item"
          :label="STATUS_META[item].label"
          :value="item"
        />
      </el-select>
      <el-button type="primary" plain @click="search">查询</el-button>
      <el-button @click="reset">重置</el-button>
    </div>

    <el-table
      v-loading="loading"
      :data="cars"
      border
      stripe
      style="width: 100%"
      @sort-change="handleSortChange"
    >
      <el-table-column label="主图" width="72">
        <template #default="{ row }">
          <el-image
            v-if="row.thumbnailUrl"
            :src="resolveAssetUrl(row.thumbnailUrl)"
            :preview-src-list="[resolveAssetUrl(row.thumbnailUrl)]"
            preview-teleported
            fit="cover"
            class="thumb"
          >
            <template #error><span class="thumb placeholder">无图</span></template>
          </el-image>
          <span v-else class="thumb placeholder">无图</span>
        </template>
      </el-table-column>
      <el-table-column label="车型" min-width="140">
        <template #default="{ row }">
          <div class="car-name">{{ row.name }}</div>
          <div class="car-meta">
            {{ row.series }} · {{ ENERGY_LABEL[row.energyType as EnergyType] }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="指导价" min-width="112">
        <template #default="{ row }">
          <span class="price">{{ formatPriceRange(row.priceMinCents, row.priceMaxCents) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="92">
        <template #default="{ row }">
          <el-tag :type="STATUS_META[row.publishStatus as PublishStatus].type" disable-transitions>
            {{ STATUS_META[row.publishStatus as PublishStatus].label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="权重" prop="sortWeight" width="130" sortable="custom">
        <template #default="{ row }">
          <el-input-number
            v-model="row.sortWeight"
            :min="0"
            :max="9999"
            :step="10"
            size="small"
            controls-position="right"
            @change="updateRanking(row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="推荐位" width="90">
        <template #default="{ row }">
          <el-switch v-model="row.recommended" @change="updateRanking(row)" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="380" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="canSubmitForReview(row)"
            link
            type="success"
            :loading="submittingId === row.id"
            @click="submitForReview(row)"
          >
            提交审核
          </el-button>
          <el-button link type="primary" @click="openLogs(row)">审核记录</el-button>
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" @click="openParameters(row)">参数</el-button>
          <el-button link type="primary" @click="openImages(row)">图片</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty v-if="!loading" :description="emptyDescription" />
      </template>
    </el-table>

    <footer class="pager">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        background
        @current-change="load"
        @size-change="search"
      />
    </footer>

    <CarFormDialog v-model="formVisible" :car-id="formCarId" @saved="load" />
    <CarImagesDrawer
      v-model="imagesVisible"
      :car-id="imagesCar?.id ?? null"
      :car-name="imagesCar?.name ?? ''"
    />
    <CarParametersDrawer
      v-model="parametersVisible"
      :car-id="parametersCar?.id ?? null"
      :car-name="parametersCar?.name ?? ''"
      @saved="load"
    />

    <el-drawer
      v-model="logsVisible"
      :title="`审核记录 · ${logsCar?.name ?? ''}`"
      size="520px"
      destroy-on-close
    >
      <el-alert
        v-if="latestReject"
        class="reject-alert"
        type="error"
        :closable="false"
        show-icon
        title="最近一次被驳回"
        :description="latestReject.comment || '审核员未填写驳回原因'"
      />
      <el-skeleton v-if="logsLoading" :rows="4" animated />
      <el-empty v-else-if="reviewLogs.length === 0" description="该车型还没有审核记录" />
      <el-table v-else :data="reviewLogs" size="small" border style="width: 100%">
        <el-table-column label="时间" width="150">
          <template #default="{ row }">{{ formatDateTime(row.occurredAt) }}</template>
        </el-table-column>
        <el-table-column label="动作" width="92">
          <template #default="{ row }">{{ REVIEW_ACTION_LABEL[row.action] ?? row.action }}</template>
        </el-table-column>
        <el-table-column label="操作人" width="96">
          <template #default="{ row }">{{ row.actor }}</template>
        </el-table-column>
        <el-table-column label="意见" min-width="140">
          <template #default="{ row }">{{ row.comment || '—' }}</template>
        </el-table-column>
      </el-table>
    </el-drawer>
  </section>
</template>

<style scoped>
.cars-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.page-header h1 {
  margin: 0;
  font-size: 20px;
}
.toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
}
.keyword {
  width: 260px;
}
.status {
  width: 140px;
}
.thumb {
  width: 60px;
  height: 40px;
  border-radius: 4px;
  display: block;
}
.thumb.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.price {
  white-space: nowrap;
}
.car-name {
  font-weight: 500;
  line-height: 1.4;
}
.car-meta {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.4;
}
.pager {
  display: flex;
  justify-content: flex-end;
}
.reject-alert {
  margin-bottom: 12px;
}
</style>
