<script setup lang="ts">
import { computed, nextTick, normalizeClass, ref, useAttrs, watch } from 'vue';
import {
  measurePopover,
  type PopoverPlan,
  raiseSelectDropdown,
  resolvePopoverPanelStyle,
  resolvePopoverView,
  resolveSelectDropdownTarget,
  shouldReturnPopoverFocus,
} from '../../core';
import type { PopoverCloseReason, PopoverProps } from './model/types';

/**
 * Поповер выбора у якоря (прототип :1144–1146): прозрачный перехватчик во весь
 * экран и панель над ним. Внутрь кладут список с поиском или календарь.
 *
 * Слой и цель портала — те же, что у панели `Select`
 * (`resolveSelectDropdownTarget`, `raiseSelectDropdown`): ближайший `<dialog>`
 * от якоря, иначе `body`, и верхний слой браузера поверх чужих `z-index`.
 */

// Атрибуты потребителя — на панель, а не на корневой перехватчик.
defineOptions({ inheritAttrs: false });

const props = defineProps<PopoverProps>();
const emit = defineEmits<{
  /**
   * Просьба закрыть: щелчок мимо панели (`outside`) или Esc (`escape`).
   * Закрывает потребитель, переводя `open` в `false`.
   */
  close: [reason: PopoverCloseReason];
}>();
const attrs = useAttrs();

const layerRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const portalTarget = ref<HTMLElement | null>(null);
const plan = ref<PopoverPlan | null>(null);
/** Нажатие пришло на перехватчик, а не в панель — см. `onLayerMouseDown`. */
let pressedOnLayer = false;
/** Фокус этого открытия уже поставлен: перезамер на ресайзе его не отнимает. */
let focused = false;

const shown = computed(() => props.open && props.anchor !== null);

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolvePopoverView({ className: consumerClass || undefined });
});

const panelAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const panelStyle = computed(() => resolvePopoverPanelStyle(plan.value));

const measure = (): void => {
  const anchor = props.anchor;
  const panel = panelRef.value;
  if (anchor && panel) {
    plan.value = measurePopover(anchor, panel, props.width);
  }
};

/**
 * Цель портала и замер: при открытии, смене якоря и ширины.
 *
 * nextTick обязателен — до него телепорт ещё не вставил панель, мерить нечего.
 * В верхний слой — до замера: попадание туда снимает обрезку чужими
 * контекстами, а размеры панели от этого не меняются. Поднимается слой
 * целиком, а не панель: перехватчик обязан лечь поверх всего, что под ним.
 */
const sync = async (): Promise<void> => {
  if (!shown.value) {
    plan.value = null;
    portalTarget.value = null;
    return;
  }
  portalTarget.value = resolveSelectDropdownTarget(props.anchor);
  await nextTick();
  if (!shown.value) {
    return;
  }
  raiseSelectDropdown(layerRef.value);
  measure();
};

watch([shown, () => props.anchor, () => props.width], sync, { immediate: true });

/**
 * Esc закрывает поповер и помечается обработанным.
 *
 * Слушатель на документе в фазе ПЕРЕХВАТА: шторка вешает свой на документ ещё
 * в setup, в фазе всплытия, и без захвата её слушатель срабатывал бы первым —
 * одно нажатие уносило бы и поповер, и шторку. Захват ставит поповер первым
 * (верхний слой — первым), а `preventDefault` шторка видит и пропускает
 * нажатие (1674fde). `stopPropagation` не нужен и вреден: событие должно дойти
 * до документа, иначе проверку `defaultPrevented` там нечему делать.
 */
const onKeydown = (event: KeyboardEvent): void => {
  if (event.key !== 'Escape' || event.defaultPrevented) {
    return;
  }
  event.preventDefault();
  emit('close', 'escape');
};

const onWindowResize = (): void => measure();

// Слушатели и возврат фокуса — на время показа. Очистка срабатывает и на
// закрытии, и на размонтировании открытого поповера.
watch(
  [shown, () => props.anchor],
  ([isShown, anchor], _previous, onCleanup) => {
    if (!isShown || !anchor) {
      return;
    }
    document.addEventListener('keydown', onKeydown, true);
    window.addEventListener('resize', onWindowResize);
    onCleanup(() => {
      document.removeEventListener('keydown', onKeydown, true);
      window.removeEventListener('resize', onWindowResize);
      focused = false;
      // Возврат — после патча: к этому моменту панель снята, и фокус либо упал
      // в `body` вместе с ней, либо стоит там, куда его перевёл потребитель.
      void nextTick(() => {
        if (shouldReturnPopoverFocus(anchor)) {
          anchor.focus();
        }
      });
    });
  },
  { immediate: true },
);

// Фокус — после замера и патча: до него панель скрыта (`visibility: hidden`),
// а скрытый элемент фокус не принимает.
watch(
  plan,
  (next) => {
    if (!next || focused || !shown.value) {
      return;
    }
    focused = true;
    (props.initialFocus ?? panelRef.value)?.focus();
  },
  { flush: 'post' },
);

/**
 * Нажатие пришло на перехватчик, а не в панель.
 *
 * Закрывает `click`, а не нажатие: сними слой по `mousedown` — и `click` от
 * пальца достался бы тому, что под ним (соседняя плашка открылась бы). Одного
 * `.self` на `click` при этом мало: `click` приходит на ОБЩЕГО предка целей
 * нажатия и отпускания, и выделение текста в поиске, отпущенное над
 * перехватчиком, закрывало бы поповер. Тот же флаг и по той же причине держат
 * шторка и модалка.
 */
const onLayerMouseDown = (event: MouseEvent): void => {
  pressedOnLayer = event.target === event.currentTarget;
};

const onLayerClick = (event: MouseEvent): void => {
  const startedOnLayer = pressedOnLayer;
  pressedOnLayer = false;
  if (startedOnLayer && event.target === event.currentTarget) {
    emit('close', 'outside');
  }
};
</script>

<template>
  <Teleport v-if="portalTarget" :to="portalTarget">
    <!-- biome-ignore lint/a11y/noStaticElementInteractions: перехватчик закрывает поповер щелчком мимо, клавиатурный путь — Escape -->
    <!-- biome-ignore lint/a11y/useKeyWithClickEvents: у перехватчика нет своей клавиатурной роли -->
    <div
      v-if="shown"
      ref="layerRef"
      :class="view.layerClassName"
      @mousedown="onLayerMouseDown"
      @click="onLayerClick"
    >
      <div
        v-bind="panelAttrs"
        ref="panelRef"
        :class="view.panelClassName"
        :style="panelStyle"
        role="dialog"
        :aria-label="label"
        tabindex="-1"
      >
        <slot />
      </div>
    </div>
  </Teleport>
</template>
