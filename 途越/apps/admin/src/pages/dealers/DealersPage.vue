<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus';
import type { DealerDto, DealerInput } from '@tuyue/contracts';
import { onMounted, reactive, ref } from 'vue';
import { ApiRequestError, dealersApi } from '../../api';

const dealers = ref<DealerDto[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');
const loading = ref(false);

const dialogVisible = ref(false);
const editingId = ref<string | null>(null);
const saving = ref(false);

/**
 * 坐标默认留空（null），不要用 0 占位。
 * (0,0) 是几内亚湾海面上的真实坐标，写进去和「未录入」是两回事（issue #75）。
 */
const emptyForm = (): DealerInput => ({
  name: '',
  city: '',
  brand: '',
  address: '',
  longitude: null,
  latitude: null,
  phone: '',
  businessHours: '',
});

const form = reactive<DealerInput>(emptyForm());

/**
 * el-input-number 清空输入框时回传 null/undefined，统一收敛成 `number | null`，
 * 避免 undefined 混进表单后又被 `?? 0` 之类的兜底悄悄写成 0。
 */
function toCoordinate(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

async function load(): Promise<void> {
  loading.value = true;
  const nextKeyword = keyword.value.trim();
  try {
    const result = await dealersApi.list({
      ...(nextKeyword ? { keyword: nextKeyword } : {}),
      page: page.value,
      pageSize: pageSize.value,
    });
    dealers.value = result.items;
    total.value = result.total;
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '门店列表加载失败');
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
  page.value = 1;
  void load();
}

function openCreate(): void {
  editingId.value = null;
  Object.assign(form, emptyForm());
  dialogVisible.value = true;
}

function openEdit(row: DealerDto): void {
  editingId.value = row.id;
  Object.assign(form, {
    name: row.name,
    city: row.city,
    brand: row.brand,
    address: row.address,
    longitude: row.longitude ?? null,
    latitude: row.latitude ?? null,
    phone: row.phone,
    businessHours: row.businessHours,
  });
  dialogVisible.value = true;
}

async function save(): Promise<void> {
  const hasLongitude = form.longitude !== null && form.longitude !== undefined;
  const hasLatitude = form.latitude !== null && form.latitude !== undefined;
  if (hasLongitude !== hasLatitude) {
    ElMessage.warning('经度与纬度需成对填写，或同时留空');
    return;
  }
  saving.value = true;
  try {
    const payload: DealerInput = {
      name: form.name.trim(),
      city: form.city.trim(),
      brand: form.brand.trim(),
      address: form.address.trim(),
      // 原样提交 null，交给后端存成「坐标待录入」；不再用 Number() 把空值转成 0。
      longitude: hasLongitude ? form.longitude : null,
      latitude: hasLatitude ? form.latitude : null,
      phone: form.phone.trim(),
      businessHours: form.businessHours.trim(),
    };
    if (editingId.value) {
      await dealersApi.update(editingId.value, payload);
      ElMessage.success('门店已更新');
    } else {
      await dealersApi.create(payload);
      ElMessage.success('门店已新增');
    }
    dialogVisible.value = false;
    await load();
  } catch (error) {
    ElMessage.error(error instanceof ApiRequestError ? error.message : '保存失败');
  } finally {
    saving.value = false;
  }
}

async function remove(row: DealerDto): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除门店「${row.name}」吗？`, '删除确认', {
      type: 'warning',
    });
  } catch {
    return;
  }
  try {
    await dealersApi.remove(row.id);
    ElMessage.success('门店已删除');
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
      <h1>门店维护</h1>
      <el-button type="primary" @click="openCreate">新增门店</el-button>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="按门店名或地址搜索"
        clearable
        class="search-input"
        @keyup.enter="search"
      />
      <el-button type="primary" @click="search">搜索</el-button>
      <el-button @click="reset">重置</el-button>
    </div>

    <p v-if="loading">加载中…</p>

    <el-empty v-else-if="dealers.length === 0" description="没有匹配的门店" />

    <template v-else>
      <el-table :data="dealers" border>
        <el-table-column prop="name" label="门店名" min-width="160" />
        <el-table-column prop="city" label="城市" width="90" />
        <el-table-column prop="brand" label="品牌" width="120" />
        <el-table-column prop="address" label="地址" min-width="200" />
        <el-table-column label="坐标" width="180">
          <template #default="{ row }">
            {{
              row.longitude != null
                ? row.longitude.toFixed(4) + ', ' + row.latitude.toFixed(4)
                : '未录入坐标'
            }}
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="电话" width="140" />
        <el-table-column prop="businessHours" label="营业时间" width="130" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="load"
          @size-change="search"
        />
      </div>
    </template>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑门店' : '新增门店'" width="560px">
      <el-form label-width="96px">
        <el-form-item label="门店名" required>
          <el-input v-model="form.name" maxlength="50" placeholder="门店名称" />
        </el-form-item>
        <el-form-item label="城市" required>
          <el-input v-model="form.city" maxlength="20" placeholder="如 上海" />
        </el-form-item>
        <el-form-item label="品牌" required>
          <el-input v-model="form.brand" maxlength="20" placeholder="如 途越 / 途越·新能源" />
        </el-form-item>
        <el-form-item label="地址" required>
          <el-input v-model="form.address" maxlength="120" placeholder="门店地址" />
        </el-form-item>
        <el-form-item label="经度">
          <el-input-number
            :model-value="form.longitude ?? undefined"
            :min="-180"
            :max="180"
            :precision="6"
            :step="0.001"
            placeholder="留空表示坐标待录入"
            class="full"
            @update:model-value="form.longitude = toCoordinate($event)"
          />
        </el-form-item>
        <el-form-item label="纬度">
          <el-input-number
            :model-value="form.latitude ?? undefined"
            :min="-90"
            :max="90"
            :precision="6"
            :step="0.001"
            placeholder="留空表示坐标待录入"
            class="full"
            @update:model-value="form.latitude = toCoordinate($event)"
          />
        </el-form-item>
        <p class="form-hint">
          坐标选填，需成对填写。留空表示坐标待录入：前台地图按地址文字降级展示，不会把门店画到 (0,0)。
        </p>
        <el-form-item label="电话">
          <el-input v-model="form.phone" maxlength="20" placeholder="联系电话" />
        </el-form-item>
        <el-form-item label="营业时间">
          <el-input v-model="form.businessHours" maxlength="40" placeholder="如 09:00-18:00" />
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
.toolbar {
  display: flex;
  gap: 8px;
  margin: 12px 0;
}
.search-input {
  width: 280px;
}
.form-hint {
  margin: 0 0 12px 96px;
  color: var(--color-ink-muted);
  font-size: var(--text-xs);
  line-height: var(--leading-snug);
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.full {
  width: 100%;
}
</style>
