/**
 * 基础组件的公共类型（US-UX-01）。
 *
 * 单独放一个文件而不是写在 <script setup> 里：`<script setup>` 不允许出现
 * ES 模块导出，类型写在里面既导不出去，也没法被页面复用来约束自己的数据。
 */

/** 按钮变体：主操作 / 次操作 / 无底操作 / 危险操作 / 纯文字 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';

/** 尺寸档位：小（表格行内、标签旁）/ 中（默认）/ 大（表单主操作、移动端） */
export type ControlSize = 'sm' | 'md' | 'lg';

/** 卡片视觉：平铺 / 描边 / 浮起 / 可点击（悬停浮起 + 焦点环） */
export type CardVariant = 'plain' | 'outlined' | 'elevated' | 'interactive';

/** 卡片内边距：无（图片贴边）/ 小 / 中 / 大 */
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

/** 标签色调，与 tokens 的语义色一一对应 */
export type TagTone = 'brand' | 'accent' | 'neutral' | 'success' | 'warning' | 'danger';

/** 标签样式：浅底 / 实底 / 描边 */
export type TagVariant = 'soft' | 'solid' | 'outline';

/** 分区标题层级，决定渲染成 h1–h4，影响读屏的标题大纲 */
export type HeadingLevel = 1 | 2 | 3 | 4;

/** 分区标题对齐方式 */
export type HeadingAlign = 'left' | 'center';
