<script setup lang="ts">
import { ArrowIcon } from '@ambt-app/icons/vue';
import { computed, inject, useSlots } from 'vue';
import { resolveMenuItemView } from '../../core';
import ActionSheetItem from '../ActionSheet/ActionSheetItem.vue';
import PopupItem from '../Popup/PopupItem.vue';
import { MENU_PRESENTATION_KEY } from './lib/presentation';
import type { MenuItemProps } from './model/types';

// Пункт меню. Оформление не своё: в панели это PopupItem, в листе снизу —
// ActionSheetItem; пункт только выбирает, кого нарисовать, по виду меню.
// Точка, счётчик и ключ живут только в панели — у пункта листа таких слотов нет,
// и меню трекера в листе их тоже не рисовало. Подсказка второй строкой (`hint`,
// слот `#hint`) — у обоих видов: погашенный пункт объясняет причину и на
// телефоне, где всплывающий `title` не показать. Атрибуты (`onClick`, `class`)
// проваливаются на корень — на тот из двух пунктов, что нарисован.
//
// Погашенный пункт (`disabled`) остаётся в фокусе — `focusable-when-disabled` у
// обоих видов: `aria-disabled` вместо нативного `disabled`, стрелки встают и на
// него, а щелчок и Enter/пробел его не выбирают и меню не закрывают (решение
// владельца 14.09, WAI-ARIA APG). Так в панели и в листе, у меню от якоря и в
// точке: разметка пункта от способа открытия не зависит, клавиатуры у меню в
// точке нет и так.

const props = withDefaults(defineProps<MenuItemProps>(), {
  type: 'button',
  tone: 'normal',
  disabled: false,
  dot: false,
  counter: undefined,
  keyLabel: undefined,
  hint: undefined,
  submenu: false,
  // `undefined`: булев проп без умолчания Vue приводит к `false`, и каждый пункт
  // стал бы `menuitemradio`.
  checked: undefined,
  checkRole: undefined,
});
const slots = useSlots();
const presentation = inject(
  MENU_PRESENTATION_KEY,
  computed(() => 'panel' as const),
);

const view = computed(() =>
  resolveMenuItemView({ submenu: props.submenu, hasTrailing: Boolean(slots.trailing) }),
);
</script>

<template>
  <ActionSheetItem
    v-if="presentation === 'sheet'"
    :type="type"
    :tone="tone"
    :disabled="disabled"
    focusable-when-disabled
    :checked="checked"
    :check-role="checkRole"
    :hint="hint"
    :aria-haspopup="view.ariaHaspopup"
    :aria-expanded="view.ariaExpanded"
  >
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
    <slot />
    <template v-if="$slots.hint" #hint>
      <slot name="hint" />
    </template>
    <template v-if="$slots.trailing || view.showChevron" #trailing>
      <slot name="trailing">
        <ArrowIcon aria-hidden="true" :class="view.chevronClassName" />
      </slot>
    </template>
  </ActionSheetItem>
  <PopupItem
    v-else
    :type="type"
    :tone="tone"
    :disabled="disabled"
    focusable-when-disabled
    :checked="checked"
    :check-role="checkRole"
    :dot="dot"
    :counter="counter"
    :key-label="keyLabel"
    :hint="hint"
    :aria-haspopup="view.ariaHaspopup"
    :aria-expanded="view.ariaExpanded"
  >
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
    <slot />
    <template v-if="$slots.hint" #hint>
      <slot name="hint" />
    </template>
    <template v-if="$slots.trailing || view.showChevron" #trailing>
      <slot name="trailing">
        <ArrowIcon aria-hidden="true" :class="view.chevronClassName" />
      </slot>
    </template>
  </PopupItem>
</template>
