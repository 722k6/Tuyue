<script setup lang="ts">
import { COMPARE_MAX_SIZE, type CarSummary } from '@tuyue/contracts';
import { AppButton } from '@tuyue/ui';
import { computed } from 'vue';
import { useCompareStore } from './compare.store';

const props = defineProps<{ car: CarSummary }>();
const store = useCompareStore();

const selected = computed(() => store.has(props.car.id));
const blocked = computed(() => !selected.value && store.isFull);
const label = computed(() => {
  if (selected.value) return '已加入对比';
  if (blocked.value) return `对比已满 ${COMPARE_MAX_SIZE} 台`;
  return '加入对比';
});

async function toggle(): Promise<void> {
  if (selected.value) {
    await store.remove(props.car.id);
    return;
  }
  await store.add(props.car);
}
</script>

<template>
  <AppButton
    class="compare-toggle"
    :class="{ 'is-selected': selected, 'is-blocked': blocked }"
    :variant="selected ? 'primary' : 'secondary'"
    size="sm"
    :data-car-id="car.id"
    :data-selected="selected ? 'true' : 'false'"
    :disabled="blocked"
    @click="toggle"
  >
    {{ label }}
  </AppButton>
</template>
