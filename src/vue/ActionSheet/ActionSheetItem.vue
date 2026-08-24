<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { resolveActionSheetItemView } from '../../core/ActionSheet';
import type { ActionSheetItemProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слотах — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ActionSheetItemProps>(), {
  tone: 'normal',
  disabled: false,
});
const attrs = useAttrs();
const slots = useSlots();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveActionSheetItemView({
    tone: props.tone,
    disabled: props.disabled,
    hasIcon: Boolean(slots.icon),
    hasTrailing: Boolean(slots.trailing),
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
  <button v-bind="rootAttrs" type="button" :role="view.role" :disabled="view.disabled">
    <span v-if="view.showIcon" :class="view.iconClassName">
      <slot name="icon" />
    </span>
    <span :class="view.labelClassName">
      <slot />
    </span>
    <span v-if="view.showTrailing" :class="view.trailingClassName">
      <slot name="trailing" />
    </span>
  </button>
</template>
