<script setup lang="ts">
/**
 * 设计规范示例页（US-UX-01）。
 *
 * 规范文档写在 docs/design/设计规范.md，但文档里的色值截图会过期，
 * 真正的验收依据是这一页：所有变量和基础组件都在这里实时渲染，
 * 改 tokens 或组件样式后刷新就能看出有没有跑偏。
 *
 * 这一页只做展示，不接业务数据，也不进导航；走查时直接访问 /design-system。
 */
import { AppButton, AppCard, AppTag, SectionHeading } from '@tuyue/ui';
import type { ButtonVariant, ControlSize, TagTone, TagVariant } from '@tuyue/ui';

const buttonVariants: ButtonVariant[] = ['primary', 'secondary', 'ghost', 'danger', 'link'];
const controlSizes: ControlSize[] = ['sm', 'md', 'lg'];
const tagTones: TagTone[] = ['brand', 'accent', 'neutral', 'success', 'warning', 'danger'];
const tagVariants: TagVariant[] = ['soft', 'solid', 'outline'];

const brandScale = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const neutralScale = [0, 50, 100, 150, 200, 300, 400, 500, 600, 700, 900];
const semanticColors = [
  { name: 'success', label: '成功' },
  { name: 'warning', label: '警告' },
  { name: 'danger', label: '危险' },
  { name: 'brand', label: '信息' },
];
const typeScale = [
  { token: '--text-4xl', size: '50px', use: 'Hero 大标题' },
  { token: '--text-3xl', size: '40px', use: '页面大标题' },
  { token: '--text-2xl', size: '32px', use: '页面标题' },
  { token: '--text-xl', size: '26px', use: '区块标题' },
  { token: '--text-lg', size: '21px', use: '卡片标题' },
  { token: '--text-md', size: '17px', use: '导语 / 强调正文' },
  { token: '--text-base', size: '15px', use: '中文正文' },
  { token: '--text-sm', size: '13px', use: '次要说明' },
  { token: '--text-xs', size: '12px', use: '标签 / 表格辅助' },
  { token: '--text-2xs', size: '11px', use: '角标、单位' },
];
const spaceScale = [1, 2, 3, 4, 5, 6, 7, 8];
const radiusScale = ['xs', 'sm', 'md', 'lg', 'xl', 'pill'];
const shadowScale = ['sm', 'md', 'lg', 'focus'];
</script>

<template>
  <div class="ds">
    <header class="ds__intro">
      <h1>途越设计规范</h1>
      <p class="ds__lead">
        视觉世界「旗舰展厅」：冷银灰展台上浮着白色圆角展板，曜石黑定字，罗索红只盖在行动按钮与差异标记上，
        深色碳纤舞台只留给 Hero 与页脚。本页由
        <code>@tuyue/ui</code> 实时渲染，是全站配色、字号、间距与基础组件的验收依据。
      </p>
    </header>

    <section class="ds__block">
      <SectionHeading
        title="色板"
        description="曜石黑承载主操作与链接，罗索红只做强调；冷银灰与纯白展板承担 90% 的界面，语义色对应仪表盘状态灯。"
      />
      <h3 class="ds__subtitle">品牌色</h3>
      <ul class="ds__swatches">
        <li v-for="step in brandScale" :key="step" class="ds__swatch">
          <span class="ds__chip" :style="{ background: `var(--color-brand-${step})` }" />
          <span class="ds__chip-label">brand-{{ step }}</span>
        </li>
      </ul>

      <h3 class="ds__subtitle">中性色</h3>
      <ul class="ds__swatches">
        <li v-for="step in neutralScale" :key="step" class="ds__swatch">
          <span class="ds__chip" :style="{ background: `var(--color-neutral-${step})` }" />
          <span class="ds__chip-label">neutral-{{ step }}</span>
        </li>
      </ul>

      <h3 class="ds__subtitle">语义色</h3>
      <ul class="ds__swatches">
        <li v-for="item in semanticColors" :key="item.name" class="ds__swatch">
          <span class="ds__chip" :style="{ background: `var(--color-${item.name})` }" />
          <span class="ds__chip-label">{{ item.label }} {{ item.name }}</span>
        </li>
      </ul>
    </section>

    <section class="ds__block">
      <SectionHeading
        title="字体阶梯"
        description="Manrope 负责拉丁与数字，思源黑体负责中文；标题最高 50px、正文 15px 起，等宽只给参数、编号与规格表。"
      />
      <ul class="ds__type-list">
        <li v-for="item in typeScale" :key="item.token" class="ds__type-row">
          <span class="ds__type-token">{{ item.token }} · {{ item.size }}</span>
          <span :style="{ fontSize: `var(${item.token})` }">途越汽车 · 从容应对每一段旅程</span>
          <span class="ds__type-use">{{ item.use }}</span>
        </li>
      </ul>
    </section>

    <section class="ds__block">
      <SectionHeading title="间距" description="4px 栅格，页面纵向节奏只从这里取值。" />
      <ul class="ds__bars">
        <li v-for="step in spaceScale" :key="step" class="ds__bar-row">
          <span class="ds__bar-label">space-{{ step }}</span>
          <span class="ds__bar" :style="{ width: `var(--space-${step})` }" />
        </li>
      </ul>
    </section>

    <section class="ds__block">
      <SectionHeading
        title="圆角与阴影"
        description="展板 20px、舞台 28px、控制件 8–12px 圆角，标签用胶囊；阴影是展台柔和落影，只有固定几档，不要再写自定义 box-shadow。"
      />
      <ul class="ds__shape-grid">
        <li v-for="radius in radiusScale" :key="radius" class="ds__shape-item">
          <span class="ds__shape-box" :style="{ borderRadius: `var(--radius-${radius})` }" />
          <span class="ds__chip-label">radius-{{ radius }}</span>
        </li>
      </ul>
      <ul class="ds__shape-grid">
        <li v-for="shadow in shadowScale" :key="shadow" class="ds__shape-item">
          <span
            class="ds__shape-box ds__shape-box--plain"
            :style="{ boxShadow: `var(--shadow-${shadow})` }"
          />
          <span class="ds__chip-label">shadow-{{ shadow }}</span>
        </li>
      </ul>
    </section>

    <section class="ds__block">
      <SectionHeading
        title="按钮"
        description="一个区域只允许一个 primary；危险操作必须用 danger，不要借主色按钮表达。"
      />
      <div class="ds__row">
        <AppButton v-for="variant in buttonVariants" :key="variant" :variant="variant">
          {{ variant }}
        </AppButton>
      </div>
      <div class="ds__row">
        <AppButton v-for="size in controlSizes" :key="size" :size="size">
          尺寸 {{ size }}
        </AppButton>
      </div>
      <div class="ds__row">
        <AppButton disabled>禁用</AppButton>
        <AppButton loading>提交中</AppButton>
        <AppButton variant="secondary" loading>保存中</AppButton>
        <AppButton variant="danger" loading>删除中</AppButton>
      </div>
    </section>

    <section class="ds__block">
      <SectionHeading
        title="标签"
        description="soft 为默认；solid 只给需要跳出来的状态（推荐、进行中）；outline 用于表格与参数区。"
      />
      <div v-for="variant in tagVariants" :key="variant" class="ds__row">
        <AppTag
          v-for="tone in tagTones"
          :key="`${variant}-${tone}`"
          :tone="tone"
          :variant="variant"
        >
          {{ tone }}
        </AppTag>
      </div>
      <div class="ds__row">
        <AppTag size="sm">小号</AppTag>
        <AppTag size="md">中号</AppTag>
        <AppTag size="lg">大号</AppTag>
      </div>
    </section>

    <section class="ds__block">
      <SectionHeading
        title="卡片"
        description="interactive 悬停时轻微上浮并加深落影；可点击元素仍必须是卡片内的链接，Tab 到链接时整卡出现罗索红焦点环。"
      />
      <ul class="ds__card-grid">
        <AppCard
          v-for="variant in ['plain', 'outlined', 'elevated'] as const"
          :key="variant"
          :variant="variant"
          tag="li"
        >
          <template #header>
            <AppTag tone="brand">{{ variant }}</AppTag>
          </template>
          <h3 class="ds__card-title">卡片标题</h3>
          <p class="ds__muted">一块白色圆角展板，可选图片区、标题区与底部操作区。</p>
          <template #footer>
            <AppButton variant="link">查看详情</AppButton>
          </template>
        </AppCard>
        <AppCard variant="interactive" tag="li">
          <template #header>
            <AppTag tone="accent">interactive</AppTag>
          </template>
          <h3 class="ds__card-title">可点击卡片</h3>
          <p class="ds__muted">悬停时上浮 4px 并加深落影，Tab 到内部链接时整卡出现罗索红焦点环。</p>
          <template #footer>
            <RouterLink to="/cars">去车型列表 →</RouterLink>
          </template>
        </AppCard>
      </ul>
    </section>

    <section class="ds__block">
      <SectionHeading
        title="分区标题"
        description="标题 + 说明 + 右侧操作入口，标题不再压线，也不另加小标签。"
      >
        <template #action>
          <AppButton variant="secondary" size="sm">查看全部</AppButton>
        </template>
      </SectionHeading>
      <SectionHeading
        :level="3"
        align="center"
        title="居中的分区标题"
        description="用于首页大区块之间，左右布局放不下时的替代方案。"
      />
    </section>
  </div>
</template>

<style scoped>
.ds {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.ds__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.ds__lead {
  max-width: 70ch;
  margin: 0;
  color: var(--color-ink-soft);
  font-size: var(--text-md);
  line-height: var(--leading-normal);
}

.ds__block {
  min-width: 0;
}

.ds__subtitle {
  margin: var(--space-5) 0 var(--space-3);
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
}

.ds__swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.ds__swatch {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.ds__chip {
  height: 48px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-md);
}

.ds__chip-label {
  font-size: var(--text-2xs);
  color: var(--color-ink-muted);
}

.ds__type-list,
.ds__bars,
.ds__shape-grid,
.ds__card-grid {
  padding: 0;
  margin: 0;
  list-style: none;
}

.ds__type-row {
  display: grid;
  grid-template-columns: 180px 1fr auto;
  gap: var(--space-3);
  align-items: baseline;
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-line-soft);
}

.ds__type-token {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.ds__type-token,
.ds__type-use {
  font-size: var(--text-xs);
  color: var(--color-ink-muted);
}

.ds__bar-row {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-1) 0;
}

.ds__bar-label {
  width: 72px;
  font-size: var(--text-xs);
  color: var(--color-ink-muted);
}

.ds__bar {
  display: block;
  height: 12px;
  border-radius: var(--radius-xs);
  background: var(--color-brand-200);
}

.ds__shape-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.ds__shape-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  align-items: center;
}

.ds__shape-box {
  display: block;
  width: 88px;
  height: 56px;
  background: var(--color-brand-50);
  border: 1px solid var(--color-brand-line);
}

.ds__shape-box--plain {
  background: var(--color-surface);
  border-color: var(--color-line-soft);
}

.ds__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
  margin-bottom: var(--space-4);
}

.ds__card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-4);
}

.ds__card-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
}

.ds__muted {
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}

@media (max-width: 640px) {
  .ds__type-row {
    grid-template-columns: 1fr;
    gap: var(--space-1);
  }
}
</style>
