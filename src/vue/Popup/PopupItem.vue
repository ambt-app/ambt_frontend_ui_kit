<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { resolvePopupItemView } from '../../core';
import type { PopupItemProps } from './model/types';

// Пункт — button, а не div: клавиатура и disabled достаются бесплатно.

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopupItemProps>(), {
  tone: 'normal',
  counter: undefined,
  keyLabel: undefined,
});
const attrs = useAttrs();
const slots = useSlots();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolvePopupItemView({
    tone: props.tone,
    disabled: props.disabled,
    focusableWhenDisabled: props.focusableWhenDisabled,
    hasIcon: Boolean(slots.icon),
    hasDot: props.dot,
    // Счётчик «0» — валидное значение, поэтому проверка на null, а не на falsy.
    hasCounter: props.counter != null,
    hasKey: Boolean(props.keyLabel),
    hasTrailing: Boolean(slots.trailing),
    className: consumerClass || undefined,
  });
});

/**
 * Щелчок по пункту, выключенному без потери фокуса. Enter и пробел на кнопке
 * рождают тот же `click`, так что гасится и выбор с клавиатуры. `preventDefault`
 * — договорённость кита «обработано» (1674fde): меню по нему не закрывается, а
 * кнопка формы не отправляет форму.
 */
const preventActivation = (event: MouseEvent): void => {
  event.preventDefault();
};

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  if (view.value.ariaDisabled === undefined) {
    return { ...rest, class: view.value.className, role: view.value.role };
  }
  // Обработчик потребителя (`@click` проваливается сюда атрибутом `onClick`) у
  // пункта, выключенного без потери фокуса, не зовётся: нативный `disabled` не
  // пропустил бы щелчок вовсе.
  return {
    ...rest,
    class: view.value.className,
    role: view.value.role,
    'aria-disabled': view.value.ariaDisabled,
    onClick: preventActivation,
  };
});
</script>

<template>
  <button v-bind="rootAttrs" :type="type ?? 'button'" :disabled="view.disabled">
    <span v-if="view.showIcon" :class="view.iconClassName">
      <slot name="icon" />
    </span>
    <span v-if="view.showDot" :class="view.dotClassName" />
    <span :class="view.labelClassName">
      <slot />
    </span>
    <span v-if="view.showCounter" :class="view.counterClassName">{{ counter }}</span>
    <span v-if="view.showKey" :class="view.keyClassName">{{ keyLabel }}</span>
    <span v-if="view.showTrailing" :class="view.trailingClassName">
      <slot name="trailing" />
    </span>
  </button>
</template>
