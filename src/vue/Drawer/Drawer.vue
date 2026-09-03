<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, useSlots, watch } from 'vue';
import { hasModalDialogOpen, prefersReducedMotion, resolveDrawerView } from '../../core';
import type { DrawerProps } from './model/types';

/**
 * Шторка справа (ADR-030).
 *
 * НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
 * закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
 * модальным диалогом, селектор находил бы её — Esc не закрывал бы её никогда.
 */

/**
 * Страховка на случай, если `animationend` не придёт: кадры могли быть сняты
 * стилистикой (у Бетона выхода нет вовсе) или подменены потребителем. Без неё
 * шторка осталась бы в DOM навсегда, перехватывая щелчки по странице.
 *
 * Заведомо длиннее самой долгой стилистики (Иней — 0.3s).
 */
const EXIT_FALLBACK_MS = 600;

const props = defineProps<DrawerProps>();
const emit = defineEmits<{ close: [] }>();
const slots = useSlots();
// Идентификаторы для связи панели с заголовком и подзаголовком — так же, как в
// React-адаптере: `aria-labelledby` на видимый заголовок вместо копии текста в
// `aria-label`, иначе скринридер объявляет подпись дважды.
const titleId = useId();
const subtitleId = useId();

const mounted = ref(props.open);
const closing = ref(false);
const panelRef = ref<HTMLElement | null>(null);
let exitTimer: ReturnType<typeof setTimeout> | null = null;

const view = computed(() => resolveDrawerView({ closing: closing.value }));

const finish = (): void => {
  closing.value = false;
  mounted.value = false;
  if (exitTimer !== null) {
    clearTimeout(exitTimer);
    exitTimer = null;
  }
};

/**
 * Фокус уходит на саму панель, а не на первый орган управления: элемент при
 * программном фокусе матчит `:focus-visible`, и кольцо загоралось бы при каждом
 * открытии мышью. Панель с `tabindex="-1"` объявляет себя по заголовку, дальше
 * Tab идёт внутрь по порядку.
 */
const focusPanel = async (): Promise<void> => {
  await nextTick();
  panelRef.value?.focus();
};

watch(
  () => props.open,
  (open) => {
    if (open) {
      closing.value = false;
      mounted.value = true;
      void focusPanel();
      return;
    }
    if (!mounted.value) {
      return;
    }
    // Кадров не будет — исчезаем сразу, иначе ждали бы события, которого нет.
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    closing.value = true;
    exitTimer = setTimeout(finish, EXIT_FALLBACK_MS);
  },
  { immediate: true },
);

/**
 * Панель играет две анимации за жизнь — появление и выход. Событие появления
 * приходит сюда же, поэтому решает флаг, а не сам факт события. Чужие кадры
 * изнутри панели отсекаем по цели: они всплывают тем же событием.
 */
const onPanelAnimationEnd = (event: AnimationEvent): void => {
  if (!closing.value || event.target !== panelRef.value) {
    return;
  }
  finish();
};

const onKeydown = (event: KeyboardEvent): void => {
  if (event.key !== 'Escape' || !mounted.value || hasModalDialogOpen()) {
    return;
  }
  event.preventDefault();
  emit('close');
};

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', onKeydown);
}

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', onKeydown);
  }
  if (exitTimer !== null) {
    clearTimeout(exitTimer);
  }
});
</script>

<template>
  <!--
    Щелчок по затемнению закрывает так же, как «Закрыть». `.self` отсекает
    щелчки, всплывшие из панели: без него любая правка внутри шторки закрывала
    бы её.
  -->
  <!-- biome-ignore lint/a11y/noStaticElementInteractions: затемнение закрывает шторку щелчком, клавиатурный путь — Escape и «Закрыть» -->
  <!-- biome-ignore lint/a11y/useKeyWithClickEvents: у затемнения нет своей клавиатурной роли -->
  <div v-if="mounted" :class="view.className" @click.self="emit('close')">
    <section
      ref="panelRef"
      :class="view.panelClassName"
      tabindex="-1"
      :aria-labelledby="titleId"
      :aria-describedby="subtitle ? subtitleId : undefined"
      @animationend="onPanelAnimationEnd"
    >
      <div :class="view.headerClassName">
        <div :class="view.infoClassName">
          <slot name="overline" />
          <h2 :id="titleId" :class="view.titleClassName">{{ title }}</h2>
          <p v-if="subtitle" :id="subtitleId" :class="view.subtitleClassName">{{ subtitle }}</p>
        </div>
        <button
          type="button"
          :class="view.closeClassName"
          :aria-label="closeAriaLabel"
          @click="emit('close')"
        >
          {{ closeLabel }} <span aria-hidden="true">✕</span>
        </button>
      </div>

      <div :class="view.bodyClassName">
        <slot />
      </div>

      <slot v-if="slots.actions" name="actions" />
    </section>
  </div>
</template>
