<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useId, useSlots } from 'vue';
import { resolveActionSheetView } from '../../core';
import type { ActionSheetProps } from './model/types';

// Class потребителя мержится в ядре, последним в списке классов. С inheritAttrs
// по умолчанию Vue приклеил бы attrs.class к корню второй раз — раскладываем сами.
defineOptions({ inheritAttrs: false });

const props = defineProps<ActionSheetProps>();
const attrs = useAttrs();
const slots = useSlots();

// Заголовок листа — это подпись меню, поэтому корень ссылается на него
// через aria-labelledby, а id нужен стабильный и уникальный.
const titleId = useId();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveActionSheetView({
    // Слот перекрывает prop, поэтому одного `title` для решения мало.
    hasTitle: Boolean(slots.title) || props.title != null,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
  };
});
</script>

<template>
  <div v-bind="rootAttrs" :role="view.role" :aria-labelledby="view.showTitle ? titleId : undefined">
    <div :class="view.grabberClassName">
      <span :class="view.handleClassName" />
    </div>
    <div :class="view.contentClassName">
      <p v-if="view.showTitle" :id="titleId" :class="view.titleClassName">
        <slot name="title">{{ title }}</slot>
      </p>
      <slot />
    </div>
  </div>
</template>
