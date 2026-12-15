<script setup lang="ts">
import type { CarDetail } from '@tuyue/contracts';
import { AppButton } from '@tuyue/ui';
import { computed, onMounted, watch } from 'vue';
import { formatPrice } from '../../shared/format';
import { useConfigStore } from './config.store';

const props = defineProps<{ car: CarDetail }>();

const config = useConfigStore();

onMounted(() => void config.load());
// 详情页在车与车之间复用时，清空上一台的勾选，避免串价
watch(
  () => props.car.id,
  () => config.resetSelection(),
);

const liveTotalCents = computed(() => props.car.priceMinCents + config.optionsPriceCents);
</script>

<template>
  <div class="configurator" :data-status="config.status">
    <p v-if="config.status === 'loading'" class="configurator__tip">选配项加载中…</p>
    <p v-else-if="config.status === 'error'" class="configurator__tip configurator__tip--error">
      选配项加载失败，请稍后重试。
    </p>

    <template v-else>
      <fieldset class="configurator__group" aria-label="车身颜色">
        <legend>车身颜色</legend>
        <label v-for="item in config.colors" :key="item.id" class="configurator__option">
          <input v-model="config.colorId" type="radio" name="car-color" :value="item.id" />
          <span class="configurator__name">{{ item.name }}</span>
          <span class="configurator__price">{{
            item.priceCents === 0 ? '标配' : formatPrice(item.priceCents)
          }}</span>
        </label>
      </fieldset>

      <fieldset class="configurator__group" aria-label="内饰">
        <legend>内饰</legend>
        <label v-for="item in config.interiors" :key="item.id" class="configurator__option">
          <input v-model="config.interiorId" type="radio" name="car-interior" :value="item.id" />
          <span class="configurator__name">{{ item.name }}</span>
          <span class="configurator__price">{{
            item.priceCents === 0 ? '标配' : formatPrice(item.priceCents)
          }}</span>
        </label>
      </fieldset>

      <fieldset class="configurator__group" aria-label="配置包">
        <legend>配置包（可多选）</legend>
        <label v-for="item in config.packages" :key="item.id" class="configurator__option">
          <input v-model="config.packageIds" type="checkbox" :value="item.id" />
          <span class="configurator__name">{{ item.name }}</span>
          <span class="configurator__price">+ {{ formatPrice(item.priceCents) }}</span>
        </label>
      </fieldset>

      <div class="configurator__summary">
        <dl class="configurator__breakdown">
          <div>
            <dt>基础指导价</dt>
            <dd>{{ formatPrice(car.priceMinCents) }}</dd>
          </div>
          <div>
            <dt>选配小计</dt>
            <dd class="configurator__options">{{ formatPrice(config.optionsPriceCents) }}</dd>
          </div>
          <div class="configurator__total-row">
            <dt>预估总价</dt>
            <dd class="configurator__total" data-testid="live-total">
              {{ formatPrice(liveTotalCents) }}
            </dd>
          </div>
        </dl>

        <AppButton
          class="configurator__submit"
          variant="primary"
          :loading="config.quoteStatus === 'loading'"
          @click="config.submitQuote(car.id)"
        >
          {{ config.quoteStatus === 'loading' ? '计算中…' : '提交报价（以服务端为准）' }}
        </AppButton>

        <p
          v-if="config.quoteStatus === 'ready' && config.quote"
          class="configurator__quote"
          data-testid="server-quote"
        >
          服务端核算总价：<strong>{{ formatPrice(config.quote.totalPriceCents) }}</strong>
        </p>
        <p
          v-else-if="config.quoteStatus === 'error'"
          class="configurator__quote configurator__quote--error"
        >
          {{ config.quoteError }}
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.configurator {
  display: grid;
  gap: var(--space-4);
}

.configurator__tip {
  margin: 0;
  font-size: var(--text-base);
  color: var(--color-ink-muted);
}

.configurator__tip--error {
  color: var(--color-danger);
}

.configurator__group {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.configurator__group legend {
  padding: 0 var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-base);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.configurator__option {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  font-size: var(--text-base);
  cursor: pointer;
}

.configurator__name {
  flex: 1;
  color: var(--color-ink);
}

.configurator__price {
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  color: var(--color-ink-muted);
}

.configurator__summary {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-5);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.configurator__breakdown {
  display: grid;
  gap: var(--space-2);
  margin: 0;
}

.configurator__breakdown > div {
  display: flex;
  justify-content: space-between;
  font-size: var(--text-base);
}

.configurator__breakdown dt {
  color: var(--color-ink-muted);
}

.configurator__breakdown dd {
  margin: 0;
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}

.configurator__total-row {
  padding-top: var(--space-2);
  border-top: 1px solid var(--color-line);
}

.configurator__total {
  font-size: var(--text-xl);
  color: var(--color-accent-strong);
}

.configurator__submit {
  justify-self: start;
}

.configurator__quote {
  margin: 0;
  font-size: var(--text-base);
  color: var(--color-ink);
}

.configurator__quote--error {
  color: var(--color-danger);
}

@media (max-width: 640px) {
  .configurator__group {
    padding: var(--space-3);
  }

  .configurator__submit {
    justify-self: stretch;
  }
}
</style>
