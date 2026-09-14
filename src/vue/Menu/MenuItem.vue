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
// и меню трекера в листе их тоже не рисовало. Атрибуты (`onClick`, `class`)
// проваливаются на корень — на тот из двух пунктов, что нарисован.

const props = withDefaults(defineProps<MenuItemProps>(), {
  type: 'button',
  tone: 'normal',
  disabled: false,
  dot: false,
  counter: undefined,
  keyLabel: undefined,
  submenu: false,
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
    :aria-haspopup="view.ariaHaspopup"
    :aria-expanded="view.ariaExpanded"
  >
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
    <slot />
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
    :dot="dot"
    :counter="counter"
    :key-label="keyLabel"
    :aria-haspopup="view.ariaHaspopup"
    :aria-expanded="view.ariaExpanded"
  >
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
    <slot />
    <template v-if="$slots.trailing || view.showChevron" #trailing>
      <slot name="trailing">
        <ArrowIcon aria-hidden="true" :class="view.chevronClassName" />
      </slot>
    </template>
  </PopupItem>
</template>
