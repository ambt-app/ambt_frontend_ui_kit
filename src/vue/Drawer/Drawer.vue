<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, useSlots, watch } from 'vue';
import { hasModalDialogOpen, isDrawerAnimated, resolveDrawerView } from '../../core';
import type { DrawerProps } from './model/types';

/**
 * Шторка справа (ADR-030).
 *
 * НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
 * закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
 * модальным диалогом, селектор находил бы её — Esc не закрывал бы её никогда.
 */

/**
 * Страховка на случай, если `animationend` не придёт: кадры мог снять
 * `prefers-reduced-motion` или переопределить потребитель. Без неё шторка
 * осталась бы в DOM навсегда, перехватывая щелчки по странице.
 *
 * Заведомо длиннее самой долгой стилистики (Иней — 0.3s).
 */
const EXIT_FALLBACK_MS = 600;

const props = defineProps<DrawerProps>();
const emit = defineEmits<{
  /** Просьба закрыть: Esc, щелчок по затемнению или кнопка «Закрыть». */
  close: [];
  /**
   * Выход доигран: панель и затемнение сняты с документа.
   *
   * Отдельно от `close`, потому что между ними проходит до 0.3s, и всё это
   * время страница ещё закрыта затемнением. Потребитель, который держит на
   * шторке `inert` фона или возврат фокуса, обязан снимать их здесь, а не по
   * своему же `open === false`: иначе в окне выхода Tab уходит на органы
   * управления под затемнением. У модалки этот сигнал даёт платформа —
   * нативное событие `close` у `<dialog>`; шторка сознательно не `dialog`
   * (ADR-030, решение 1), поэтому объявляет его сама.
   *
   * Событие про ВЫХОД, а не про размонтирование: снимут сам `<Drawer>` при
   * `open === true` — оно не придёт. Так и задумано, потому что снимать
   * шторку самому и значит отменять выход, ради которого `open` и сделан
   * пропом; а тот, кто её снял, и без события знает, что её больше нет.
   *
   * По той же причине его не будет, если `open` вернулся РАНЬШЕ, чем панель
   * успела уйти из документа: уходить было нечему, отменять вокруг неё нечего.
   * Успела уйти и вернулась — событие про тот, состоявшийся выход придёт.
   */
  exited: [];
}>();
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
/** Нажатие пришло на затемнение, а не в панель — см. `onLayerMouseDown`. */
let pressedOnBackdrop = false;

/** Снять страховочный таймер выхода, если он висит. */
const clearExitTimer = (): void => {
  if (exitTimer !== null) {
    clearTimeout(exitTimer);
    exitTimer = null;
  }
};

const view = computed(() => resolveDrawerView({ closing: closing.value }));

/**
 * Конец выхода: панель и затемнение уходят из документа.
 *
 * `exited` шлём только если было что снимать — `finish()` зовут три источника
 * (кадров нет, `animationend`, страховочный таймер), и повторный вызов не
 * должен рождать второе событие.
 *
 * И шлём его ПОСЛЕ патча DOM. `mounted.value = false` лишь планирует перерисовку,
 * поэтому синхронный `emit` заставал бы слой ещё в документе — а обработчик
 * читает контракт «шторки больше нет». В React этот же вызов живёт в эффекте,
 * то есть уже после коммита; `nextTick` выравнивает адаптеры на одном моменте.
 */
const finish = (): void => {
  const wasMounted = mounted.value;
  closing.value = false;
  mounted.value = false;
  clearExitTimer();
  if (!wasMounted) {
    return;
  }
  void nextTick(() => {
    // Пока событие ждало патча, потребитель мог вернуть `open` — и тогда патча
    // не было вовсе: Vue схлопывает `false` → `true` в одну перерисовку, панель
    // из документа не уходила, а `exited` обещает обратное. Потребитель по нему
    // снимает `inert` с фона и возвращает фокус, то есть разбирает хром вокруг
    // шторки, которая осталась на экране.
    //
    // React такого не допускает по устройству: его вызов живёт в эффекте того
    // коммита, где узел действительно сняли. Эта проверка возвращает Vue к тому
    // же смыслу — «событие только если панель и правда ушла».
    if (mounted.value) {
      return;
    }
    emit('exited');
  });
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

/**
 * Выход: ждём кадры, а если их нет — исчезаем сразу.
 *
 * Проверка идёт ПОСЛЕ `nextTick`, когда класс выхода уже на слое: до него
 * `getComputedStyle` вернул бы анимацию ВХОДА (`--mAnim`), которая непуста
 * всегда, и «кадров нет» не определилось бы никогда.
 *
 * Кадров может не быть по двум причинам: `prefers-reduced-motion` снимает их
 * медиазапросом, и потребитель вправе переопределить `--ovOut` в `none`. Обе
 * закрывает одна проверка.
 */
const startExit = async (): Promise<void> => {
  await nextTick();
  if (!closing.value) {
    return;
  }
  if (!isDrawerAnimated(panelRef.value)) {
    finish();
    return;
  }
  clearExitTimer();
  exitTimer = setTimeout(finish, EXIT_FALLBACK_MS);
};

watch(
  () => props.open,
  (open) => {
    if (open) {
      // Таймер прошлого выхода снимается ЗДЕСЬ, и это не уборка ради порядка.
      // Открыли шторку раньше, чем доиграл выход предыдущей (в профиле — закрыл
      // одну карточку и сразу открыл другую), — и висящий таймер вызвал бы
      // `finish()` у уже открытой панели. `props.open` при этом остался бы `true`,
      // watch больше не сработал бы, и вернуть шторку было бы нечем.
      //
      // React той же ошибки не допускает по устройству: у него страховка живёт в
      // эффекте по `closing`, и его cleanup снимает таймер сам.
      clearExitTimer();
      closing.value = false;
      mounted.value = true;
      void focusPanel();
      return;
    }
    if (!mounted.value) {
      return;
    }
    closing.value = true;
    void startExit();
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
  // Esc, который уже кто-то обработал, — не наш. Открытый `Select` внутри
  // шторки закрывает свой список на поле и зовёт `preventDefault` раньше, чем
  // событие доходит до документа: без этой проверки одно нажатие закрывало бы
  // и список, и шторку вместе с набранной правкой.
  if (event.key !== 'Escape' || event.defaultPrevented || !mounted.value || hasModalDialogOpen()) {
    return;
  }
  event.preventDefault();
  emit('close');
};

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', onKeydown);
}

/**
 * Нажатие пришло на затемнение, а не в панель.
 *
 * Одного `.self` на `click` недостаточно, и это не перестраховка: `click`
 * приходит на ОБЩЕГО предка целей нажатия и отпускания. Выделил текст в панели,
 * отпустил над затемнением — общим предком оказывается слой, `.self` совпадает,
 * и шторка закрылась бы вместе с набранной правкой. Тот же флаг и по той же
 * причине держит `Modal`.
 */
const onLayerMouseDown = (event: MouseEvent): void => {
  pressedOnBackdrop = event.target === event.currentTarget;
};

const onLayerClick = (event: MouseEvent): void => {
  const startedOnBackdrop = pressedOnBackdrop;
  pressedOnBackdrop = false;
  if (startedOnBackdrop && event.target === event.currentTarget) {
    emit('close');
  }
};

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', onKeydown);
  }
  clearExitTimer();
});
</script>

<template>
  <!--
    Щелчок по затемнению закрывает так же, как «Закрыть». Решают ДВА события:
    `click` один сказал бы «да» и на щелчке, начатом внутри панели (см.
    `onLayerMouseDown`).
  -->
  <!-- biome-ignore lint/a11y/noStaticElementInteractions: затемнение закрывает шторку щелчком, клавиатурный путь — Escape и «Закрыть» -->
  <!-- biome-ignore lint/a11y/useKeyWithClickEvents: у затемнения нет своей клавиатурной роли -->
  <div v-if="mounted" :class="view.className" @mousedown="onLayerMouseDown" @click="onLayerClick">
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
