<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveSkeletonView } from '../../core';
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
    // Как в React: class потребителя мержится в resolveSkeletonView, иначе
    // rootAttrs.class перетирает attrs.class при v-bind spread.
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
      <div :class="view.topClassName">
        <div :class="view.blockClassNames.title" />
        <div :class="view.rowClassName">
          <div :class="view.blockClassNames.prefix" />
          <div :class="view.blockClassNames.meta" />
        </div>
      </div>
      <div :class="view.blockClassNames.date" />
    </template>

    <!-- Карточка канбана: ключ задачи, две строки заголовка, плашка и имя
         исполнителя одной строкой. -->
    <template v-else-if="view.shape === 'kanban-card'">
      <div :class="view.blockClassNames.key" />
      <div :class="view.blockClassNames.line" />
      <div :class="view.blockClassNames.lineShort" />
      <div :class="view.rowClassName">
        <div :class="view.blockClassNames.assigneeAvatar" />
        <div :class="view.blockClassNames.assignee" />
      </div>
    </template>

    <!-- Строка участников: аватар, имя, роль и дата вступления у правого края.
         Ветка проверяет shape явно, а не висит на v-else: React рисует формы по
         Record, и незнакомая форма там даст пусто — здесь должно быть так же. -->
    <template v-else-if="view.shape === 'table-row'">
      <div :class="view.blockClassNames.avatar" />
      <div :class="view.blockClassNames.name" />
      <div :class="view.blockClassNames.role" />
      <div :class="view.spacerClassName" />
      <div :class="view.blockClassNames.joined" />
    </template>
  </div>
</template>
