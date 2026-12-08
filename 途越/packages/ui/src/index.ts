/**
 * @tuyue/ui —— 途越基础组件与设计变量（US-UX-01）。
 *
 * 组件按需引入：
 *   import { AppButton, AppTag } from '@tuyue/ui';
 *
 * 样式分三层，引入顺序不能颠倒（后引入的覆盖前面的）：
 *   import '@tuyue/ui/tokens.css';   // 变量
 *   import '@tuyue/ui/base.css';     // 全局底座
 *   import '@tuyue/ui/element-theme.css'; // 仅后台，把 Element Plus 指到同一套变量
 */
export { default as AppButton } from './components/AppButton.vue';
export { default as AppCard } from './components/AppCard.vue';
export { default as AppTag } from './components/AppTag.vue';
export { default as SectionHeading } from './components/SectionHeading.vue';

export type {
  ButtonVariant,
  CardPadding,
  CardVariant,
  ControlSize,
  HeadingAlign,
  HeadingLevel,
  TagTone,
  TagVariant,
} from './types';
