<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { skeletonClassNames as cn, resolveSkeletonView } from '../../core/Skeleton';
import type { SkeletonProps } from './model/types';

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SkeletonProps>(), {
  shape: 'board-tile',
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSkeletonView({
    shape: props.shape,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    'aria-hidden': view.value.ariaHidden,
  };
});
</script>

<template>
  <div v-bind="rootAttrs">
    <!-- Плитка доски: название, префикс ключа со счётчиком, дата обновления. -->
    <template v-if="view.shape === 'board-tile'">
      <div :class="cn.top">
        <div :class="[cn.block, cn.blockTitle]" />
        <div :class="cn.row">
          <div :class="[cn.block, cn.blockPrefix, cn.blockPill]" />
          <div :class="[cn.block, cn.blockMeta, cn.blockPill]" />
        </div>
      </div>
      <div :class="[cn.block, cn.blockDate]" />
    </template>

    <!-- Карточка канбана: ключ задачи, две строки заголовка, исполнитель. -->
    <template v-else-if="view.shape === 'kanban-card'">
      <div :class="[cn.block, cn.blockKey]" />
      <div :class="[cn.block, cn.blockLine]" />
      <div :class="[cn.block, cn.blockLineShort]" />
      <div :class="[cn.block, cn.blockAssignee]" />
    </template>

    <!-- Строка участников: аватар, имя, роль и дата вступления у правого края. -->
    <template v-else>
      <div :class="[cn.block, cn.blockAvatar, cn.blockCircle]" />
      <div :class="[cn.block, cn.blockName]" />
      <div :class="[cn.block, cn.blockRole, cn.blockPill]" />
      <div :class="cn.spacer" />
      <div :class="[cn.block, cn.blockJoined]" />
    </template>
  </div>
</template>
