<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { resolveActionSheetItemView } from '../../core';
import type { ActionSheetItemProps } from './model/types';

// Class потребителя мержится в ядре, последним в списке классов. С inheritAttrs
// по умолчанию Vue приклеил бы attrs.class к корню второй раз — раскладываем сами.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ActionSheetItemProps>(), {
  type: 'button',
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
    focusableWhenDisabled: props.focusableWhenDisabled,
    hasIcon: Boolean(slots.icon),
    hasTrailing: Boolean(slots.trailing),
    className: consumerClass || undefined,
  });
});

/**
 * Щелчок по пункту, выключенному без потери фокуса: Enter и пробел рождают тот
 * же `click`. `preventDefault` — «обработано» (1674fde), как у `PopupItem`.
 */
const preventActivation = (event: MouseEvent): void => {
  event.preventDefault();
};

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  if (view.value.ariaDisabled === undefined) {
    return { ...rest, class: view.value.className };
  }
  // Обработчик потребителя у пункта, выключенного без потери фокуса, не зовётся:
  // нативный `disabled` не пропустил бы щелчок вовсе.
  return {
    ...rest,
    class: view.value.className,
    'aria-disabled': view.value.ariaDisabled,
    onClick: preventActivation,
  };
});
</script>

<template>
  <button v-bind="rootAttrs" :type="type" :role="view.role" :disabled="view.disabled">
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
