<script setup lang="ts">
import { CheckIcon } from '@ambt-app/icons/vue';
import {
  computed,
  normalizeClass,
  onBeforeUpdate,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
} from 'vue';
import { resolveActionSheetItemView } from '../../core';
import type { ActionSheetItemProps } from './model/types';

// Class потребителя мержится в ядре, последним в списке классов. С inheritAttrs
// по умолчанию Vue приклеил бы attrs.class к корню второй раз — раскладываем сами.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ActionSheetItemProps>(), {
  type: 'button',
  tone: 'normal',
  disabled: false,
  // Явное `undefined` — довод у `PopupItem`.
  selected: undefined,
  // `undefined` — иначе каждый пункт стал бы `menuitemradio`.
  checked: undefined,
});
const attrs = useAttrs();
const slots = useSlots();
const hintId = useId();

/** Передан ли слот `#hint` — состоянием, а не из `computed`: довод у `PopupItem`. */
const hintSlot = shallowRef(Boolean(slots.hint));
onBeforeUpdate(() => {
  hintSlot.value = Boolean(slots.hint);
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveActionSheetItemView({
    tone: props.tone,
    disabled: props.disabled,
    focusableWhenDisabled: props.focusableWhenDisabled,
    selected: props.selected,
    checked: props.checked,
    checkRole: props.checkRole,
    hasIcon: Boolean(slots.icon),
    hasTrailing: Boolean(slots.trailing),
    // Слот перекрывает проп, поэтому одного `hint` для решения мало.
    hasHint: hintSlot.value || (props.hint !== undefined && props.hint !== ''),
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
  // Описание потребителя дополняется подсказкой, а не вытесняется — как у `PopupItem`.
  const describedBy =
    [
      typeof rest['aria-describedby'] === 'string' ? rest['aria-describedby'] : undefined,
      view.value.showHint ? hintId : undefined,
    ]
      .filter(Boolean)
      .join(' ') || undefined;
  const base = {
    ...rest,
    class: view.value.className,
    'aria-checked': view.value.ariaChecked,
    'aria-describedby': describedBy,
  };
  if (view.value.ariaDisabled === undefined) {
    return base;
  }
  // Обработчик потребителя у пункта, выключенного без потери фокуса, не зовётся:
  // нативный `disabled` не пропустил бы щелчок вовсе.
  return {
    ...base,
    'aria-disabled': view.value.ariaDisabled,
    onClick: preventActivation,
  };
});
</script>

<template>
  <button v-bind="rootAttrs" :type="type" :role="view.role" :disabled="view.disabled">
    <!-- Слот точки выбранного — как у `PopupItem`. -->
    <span v-if="view.showSelection" :class="view.selectionClassName" aria-hidden="true">
      <span v-if="view.showSelectionDot" :class="view.selectionDotClassName" />
    </span>
    <!-- Колонка отметки ✓ — пункт выбора меню (K-53): первой, как точка выбранного. -->
    <span v-if="view.showCheck" :class="view.checkClassName" aria-hidden="true">
      <CheckIcon v-if="view.showCheckIcon" :class="view.checkIconClassName" />
    </span>
    <span v-if="view.showIcon" :class="view.iconClassName">
      <slot name="icon" />
    </span>
    <span v-if="view.showHint" :class="view.textClassName">
      <span :class="view.labelClassName">
        <slot />
      </span>
      <!-- Описание, а не часть имени — довод у `PopupItem`. -->
      <span :id="hintId" :class="view.hintClassName" aria-hidden="true">
        <slot name="hint">{{ hint }}</slot>
      </span>
    </span>
    <span v-else :class="view.labelClassName">
      <slot />
    </span>
    <span v-if="view.showTrailing" :class="view.trailingClassName">
      <slot name="trailing" />
    </span>
  </button>
</template>
