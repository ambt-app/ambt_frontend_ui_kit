<script setup lang="ts">
import { computed, nextTick, normalizeClass, provide, ref, useAttrs, watch } from 'vue';
import {
  measurePopover,
  type PopoverPlan,
  raiseSelectDropdown,
  resolvePopoverPanelStyle,
  resolvePopoverTabTarget,
  resolvePopoverView,
  resolveSelectDropdownTarget,
  resolveSheetHandleView,
  resolveSheetTitle,
  SHEET_EXIT_GLYPH,
  shouldPopoverTakeEscape,
  shouldReturnPopoverFocus,
  trackSheetKeyboardInset,
} from '../../core';
import { useSheetControl } from '../shared/useSheetControl';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { POPOVER_PRESENTATION_KEY } from './lib/presentation';
import type { PopoverCloseReason, PopoverProps } from './model/types';

/**
 * Поповер выбора у якоря (прототип :1144–1146): прозрачный перехватчик во весь
 * экран и панель над ним. Внутрь кладут список с поиском или календарь.
 *
 * Слой и цель портала — те же, что у панели `Select`
 * (`resolveSelectDropdownTarget`, `raiseSelectDropdown`): ближайший `<dialog>`
 * от якоря, иначе `body`, и верхний слой браузера поверх чужих `z-index`.
 *
 * ## Контракт: поповер модален, и для клавиатуры тоже
 *
 * Пока поповер открыт, фокус не покидает панель: Tab с последнего органа
 * управления приводит к первому, Shift+Tab с первого — к последнему
 * (`resolvePopoverTabTarget`). Закрывают поповер Esc и щелчок мимо, и только
 * они; на закрытии фокус возвращается на якорь.
 *
 * Граница у круга одна: он ловит нажатия изнутри слоя, то есть держит фокус,
 * пока тот в панели. Сам поповер наружу его не отпускает, но потребитель,
 * уведший фокус на страницу своими руками, выходит и из круга — Esc там
 * работает (слушатель на `<html>`), Tab уже нет. Тащить фокус обратно
 * слушателем `focusin` на документе нельзя: под него попал бы и вложенный
 * поповер, уехавший своим телепортом, — фокус выдёргивало бы из чужой открытой
 * панели.
 *
 * Выбрано это, а не «честно немодальный поповер, закрывающийся по уходу
 * фокуса», по трём причинам.
 *
 * 1. Немодальным поповер не станет: перехватчик щелчков во весь экран
 *    (прототип :1145) уже делает страницу под ним недоступной мыши. Убрать его
 *    нельзя — на нём держится закрытие щелчком мимо. Значит, выбор был не между
 *    модальным и немодальным поповером, а между модальным и наполовину
 *    модальным: мышь не проходит, Tab проходит. Клавиатурный путь остаётся
 *    вторым сортом ровно в том компоненте, который объявил себя `role="dialog"`.
 * 2. Закрытие по уходу фокуса теряет работу пользователя молча. Tab за
 *    последнюю строку списка — обычный промах, а не отказ от выбора: набранный
 *    в поиске фильтр исчез бы вместе с панелью, и почему — не видно.
 * 3. У кита уже есть модальная поверхность — `Modal`; там фокус держит сама
 *    платформа (`<dialog>` + `showModal()`). Поповеру этот механизм закрыт:
 *    модальный диалог попал бы в `dialog:modal`, а по этому селектору `Drawer`
 *    (`hasModalDialogOpen`) и сам поповер (`shouldPopoverTakeEscape`) узнают
 *    «поверх открыто что-то чужое» — Esc перестал бы закрывать и поповер, и
 *    шторку. Отсюда ручной круг табуляции: контракт тот же, что у `Modal`,
 *    механизм другой, потому что платформенный недоступен. Шторка (`Drawer`)
 *    фокус не держит и не должна: она не `<dialog>` и `role="dialog"` не
 *    объявляет (ADR-030) — там расхождения между мышью и клавиатурой нет.
 */

// Атрибуты потребителя — на панель, а не на корневой перехватчик.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopoverProps>(), {
  // Явное `undefined`: в типе есть `false`, и без умолчания Vue приводил бы
  // отсутствующий проп к `false` — лист терял бы заголовок у всех потребителей.
  sheetTitle: undefined,
  presentation: 'auto',
  closeLabel: 'Close',
  expandLabel: 'Expand',
  collapseLabel: 'Collapse',
});
const emit = defineEmits<{
  /**
   * Просьба закрыть: щелчок мимо панели или выход из листа (`outside`) или Esc
   * (`escape`). Закрывает потребитель, переводя `open` в `false`.
   */
  close: [reason: PopoverCloseReason];
}>();
const attrs = useAttrs();

const layerRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
/** Затемнение листа: нажатие на него — то же «мимо панели», что на слой. */
const backdropRef = ref<HTMLElement | null>(null);
const portalTarget = ref<HTMLElement | null>(null);
const plan = ref<PopoverPlan | null>(null);
/** Нажатие пришло на перехватчик, а не в панель — см. `onLayerMouseDown`. */
let pressedOnLayer = false;
/** Фокус этого открытия уже поставлен: перезамер на ресайзе его не отнимает. */
let focused = false;

const shown = computed(() => props.open && props.anchor !== null);
const resolved = useSheetPresentation(() => props.presentation);
// Вид — содержимому: строки пикера `Select` в листе ведут себя иначе (K-17).
provide(POPOVER_PRESENTATION_KEY, resolved);

/**
 * Положение листа, ручка и смахивание (L3-15, L3-24g). Открытый лист не
 * сжимается — держит достигнутую высоту: выдача списка с поиском внутри
 * сужается с каждым символом, месяц календаря бывает на неделю короче, а верх
 * листа со строкой поиска ехал бы вниз. Снимается на закрытии, на возврате к
 * панели и на размонтировании: панель — тот же узел, и высота листа осталась
 * бы на ней. Смахнутый лист закрывается с той же причиной, что щелчок мимо.
 */
const detent = useSheetControl({
  active: () => shown.value && resolved.value === 'sheet',
  layer: layerRef,
  hold: true,
  onDismiss: () => emit('close', 'outside'),
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolvePopoverView({
    className: consumerClass || undefined,
    presentation: resolved.value,
    detent: detent.value,
  });
});
/** Видимый заголовок листа: `sheetTitle`, без него — `label`; `false` — без заголовка. */
const title = computed(() => resolveSheetTitle(props.sheetTitle, props.label));

const handle = computed(() =>
  resolveSheetHandleView({
    detent: detent.value,
    expandLabel: props.expandLabel,
    collapseLabel: props.collapseLabel,
  }),
);

const panelAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

// Координат у листа нет: он прижат к низу экрана, и инлайн-стиля на нём нет.
const panelStyle = computed(() =>
  view.value.isSheet ? undefined : resolvePopoverPanelStyle(plan.value),
);

const measure = (): void => {
  // Лист якорь не мерит — ни на открытии, ни на ресайзе окна.
  if (view.value.isSheet) {
    return;
  }
  const anchor = props.anchor;
  const panel = panelRef.value;
  if (anchor && panel) {
    plan.value = measurePopover(anchor, panel, props.width);
  }
};

/**
 * Фокус этого открытия — один раз: в `initialFocus`, иначе на саму панель.
 * Ставится, когда панель видна: у панели — после замера, у листа — как только
 * он в документе.
 */
const focusInitial = (): void => {
  if (focused || !shown.value) {
    return;
  }
  focused = true;
  (props.initialFocus ?? panelRef.value)?.focus();
};

/**
 * Цель портала и замер: при открытии, смене якоря, ширины и вида.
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
    // Фокус ставится заново только на следующем открытии. Смена якоря или
    // ширины у открытого поповера — перезамер, и фокус, который пользователь
    // уже перевёл внутрь панели, он не отнимает (так же в React).
    focused = false;
    return;
  }
  portalTarget.value = resolveSelectDropdownTarget(props.anchor);
  await nextTick();
  if (!shown.value) {
    return;
  }
  // Выход листа (K-09) — первый в обходе Tab и есть только у листа. Смена вида
  // снимает его вместе с фокусом, и фокус падает в `body` — вне модального
  // поповера. Тогда фокус ставится заново тем же правилом, что при открытии.
  // Фокус, оставшийся внутри (строка поиска), не трогаем: узлы содержимого те же.
  const active = document.activeElement;
  if (active === null || active === document.body) {
    focused = false;
  }
  raiseSelectDropdown(layerRef.value);
  if (view.value.isSheet) {
    // Лист якорь не мерит: он прижат к низу экрана и виден сразу, без
    // `visibility: hidden` до замера. Фокус поэтому не ждёт плана — хватает
    // того, что лист уже в документе. Ещё один `nextTick`, как у листа меню:
    // шаблонный ref потребителя (`initialFocus`) доезжает до пропа только
    // рендером родителя, а тот идёт следующим проходом после вставки слота.
    // У панели ту же паузу даёт замер — фокус там ставит watcher плана.
    plan.value = null;
    await nextTick();
    // За паузу поповер могли закрыть или вернуть к панели — та ставит фокус
    // сама, после замера, и раньше него скрытая панель фокус не примет.
    if (shown.value && view.value.isSheet) {
      focusInitial();
    }
    return;
  }
  measure();
};

// Смена вида у открытого поповера фокус заново не ставит: панель и обёртка
// содержимого остаются теми же узлами (меняются только классы), и фокус,
// который пользователь перевёл внутрь, стоит на месте. Поставить его ещё раз
// значило бы выдернуть его из строки поиска на `initialFocus` или на панель.
// Ставит его только следующее открытие (`focused` сбрасывает закрытие в `sync`).
watch([shown, () => props.anchor, () => props.width, () => view.value.isSheet], sync, {
  immediate: true,
});

/**
 * Лист держится над экранной клавиатурой: внутри бывает строка поиска
 * (`trackSheetKeyboardInset`). Отписка — на закрытии, на возврате к панели и
 * на размонтировании.
 */
watch(
  [shown, () => view.value.isSheet, layerRef],
  ([isShown, isSheet, layer], _previous, onCleanup) => {
    if (!isShown || !isSheet || !layer) {
      return;
    }
    onCleanup(trackSheetKeyboardInset(layer));
  },
  { flush: 'post' },
);

/**
 * Esc закрывает поповер и помечается обработанным.
 *
 * Основной путь — на самом слое (`onLayerKeyDown`). Всплывая туда, нажатие
 * уже прошло всё, что внутри панели, и обработчик внутри успевает первым:
 * встроенный `Select`, вложенный поповер, поле со своим Esc закрывают своё и
 * зовут `preventDefault`, а поповер такое нажатие пропускает
 * (`shouldPopoverTakeEscape`).
 *
 * Запасной — на `<html>` в фазе всплытия, для Esc, пришедшего мимо панели:
 * фокус из панели увёл сам потребитель. Своими руками поповер фокус наружу не
 * отдаёт — Tab держит круг, а нажатие на перехватчик отменено
 * (`onLayerMouseDown`). Место выбрано по порядку:
 * - после захвата на документе — там слушает открытый список `Select`, и его
 *   Esc закрывает список, а не весь поповер. Захват на документе здесь не
 *   годится: поповер открыт раньше списка, и его слушатель стоял бы первым;
 * - раньше всплытия на документе — там слушает шторка: поповер поверх неё
 *   закрывается первым, а его `preventDefault` она пропускает (1674fde).
 * Нажатие, которое уже взял слой, приходит туда помеченным и пропускается.
 *
 * `stopPropagation` не нужен и вреден: событие должно дойти до документа, иначе
 * проверку `defaultPrevented` у шторки нечему делать.
 */
const onEscape = (event: KeyboardEvent): void => {
  const anchor = props.anchor;
  if (!anchor || !shouldPopoverTakeEscape(event, anchor)) {
    return;
  }
  event.preventDefault();
  emit('close', 'escape');
};

/**
 * Клавиатура на самом слое: сначала круг табуляции, потом Esc.
 *
 * Оба нажатия ловятся здесь, а не на документе: нажатие со страницы за
 * перехватчиком слою не принадлежит. Поповер над поповером уезжает телепортом
 * и всплывает по DOM, то есть в этот слой не попадает; в React дерево
 * компонентов приводит такое нажатие сюда, и его отсекает круг
 * (`resolvePopoverTabTarget` берёт только цели внутри своей панели) — правило
 * общее, поэтому адаптеры ведут себя одинаково. Запасной слушатель на `<html>`
 * берёт только Esc: Tab, пришедший мимо панели, — уже не наш.
 *
 * Tab первым: он и Esc не пересекаются, а порядок проверок ставит более частое
 * нажатие вперёд. Круг замыкает `preventDefault` — иначе платформа увела бы
 * фокус ещё на шаг от того, куда мы его только что поставили.
 */
const onLayerKeyDown = (event: KeyboardEvent): void => {
  const panel = panelRef.value;
  if (panel) {
    const target = resolvePopoverTabTarget(event, panel, event.target as HTMLElement | null);
    if (target) {
      event.preventDefault();
      target.focus();
      return;
    }
  }
  onEscape(event);
};

const onWindowResize = (): void => measure();

// Слушатели и возврат фокуса — на время показа. Очистка срабатывает и на
// закрытии, и на смене якоря, и на размонтировании открытого поповера.
watch(
  [shown, () => props.anchor],
  ([isShown, anchor], _previous, onCleanup) => {
    if (!isShown || !anchor) {
      return;
    }
    const root = anchor.ownerDocument.documentElement;
    root.addEventListener('keydown', onEscape);
    window.addEventListener('resize', onWindowResize);
    onCleanup(() => {
      root.removeEventListener('keydown', onEscape);
      window.removeEventListener('resize', onWindowResize);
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
// а скрытый элемент фокус не принимает. Лист плана не получает и ставит фокус
// сам (`sync`).
watch(
  plan,
  (next) => {
    if (next) {
      focusInitial();
    }
  },
  { flush: 'post' },
);

/**
 * Нажатие пришло мимо панели: на сам перехватчик или на затемнение листа,
 * которое лежит поверх него во весь экран.
 */
const isLayerPress = (event: Event): boolean =>
  event.target === event.currentTarget ||
  (backdropRef.value !== null && event.target === backdropRef.value);

/**
 * Нажатие по самому перехватчику дальше не идёт.
 *
 * К предкам по дереву компонентов оно и так не доходит: телепорт всплывает по
 * DOM, а не по дереву. Остановка здесь — ради документа и ради одинакового
 * поведения адаптеров: React гасит всплытие по своему дереву только
 * `stopPropagation`, который глушит и нативное событие, и без этой строки
 * документные слушатели видели бы щелчок мимо в Vue и не видели в React.
 * Останавливается вся цепочка щелчка — нажатие, отпускание, `click`, — и только
 * своя: события из панели идут своим путём.
 */
const swallowLayerPress = (event: Event): void => {
  if (isLayerPress(event)) {
    event.stopPropagation();
  }
};

/**
 * Нажатие пришло на перехватчик, а не в панель.
 *
 * Закрывает `click`, а не нажатие: сними слой по `mousedown` — и `click` от
 * пальца достался бы тому, что под ним (соседняя плашка открылась бы). Одного
 * `.self` на `click` при этом мало: `click` приходит на ОБЩЕГО предка целей
 * нажатия и отпускания, и выделение текста в поиске, отпущенное над
 * перехватчиком, закрывало бы поповер. Тот же флаг и по той же причине держат
 * шторка и модалка.
 *
 * Своё нажатие ещё и отменяется: перехватчик не фокусируем, и по умолчанию оно
 * уронило бы фокус в `body`. Круг табуляции ловит нажатия только изнутри слоя —
 * из `body` Tab ушёл бы на страницу под открытым поповером, то есть ровно туда,
 * откуда его убрали. А закрытие щелчком мимо от этого не страдает: `click`
 * отменой `mousedown` не гасится (то же и по той же причине делает список
 * `Select`).
 */
const onLayerMouseDown = (event: MouseEvent): void => {
  pressedOnLayer = isLayerPress(event);
  if (pressedOnLayer) {
    event.preventDefault();
  }
  swallowLayerPress(event);
};

const onLayerClick = (event: MouseEvent): void => {
  const startedOnLayer = pressedOnLayer;
  pressedOnLayer = false;
  swallowLayerPress(event);
  if (startedOnLayer && isLayerPress(event)) {
    emit('close', 'outside');
  }
};
</script>

<template>
  <Teleport v-if="portalTarget" :to="portalTarget">
    <!-- biome-ignore lint/a11y/noStaticElementInteractions: перехватчик закрывает поповер щелчком мимо, клавиатурный путь — Escape -->
    <div
      v-if="shown"
      ref="layerRef"
      :class="view.layerClassName"
      @pointerdown="swallowLayerPress"
      @pointerup="swallowLayerPress"
      @mousedown="onLayerMouseDown"
      @mouseup="swallowLayerPress"
      @click="onLayerClick"
      @keydown="onLayerKeyDown"
    >
      <!-- Затемнение листа (ADR-058). Слой остаётся перехватчиком: нажатие на
           затемнение — то же «мимо панели» (`isLayerPress`), закрывает `click`. -->
      <div
        v-if="view.isSheet"
        ref="backdropRef"
        :class="view.sheetBackdropClassName"
        aria-hidden="true"
      />
      <!-- Модальность объявлена, а не подразумевается: под панелью перехватчик
           щелчков, а круг табуляции не выпускает фокус наружу — screen reader
           обязан знать то же, что мышь и клавиатура, иначе виртуальный курсор
           остаётся единственным способом молча выйти из этого диалога. В листе
           это всё то же самое — меняется только поверхность. -->
      <div
        v-bind="panelAttrs"
        ref="panelRef"
        :class="view.panelClassName"
        :style="panelStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="label"
        tabindex="-1"
      >
        <!-- Ручка и заголовок листа — оформление `ActionSheet` (ADR-058);
             поверхность листа — сама панель. Заголовок — та же подпись, что у
             диалога (`aria-label`), поэтому скринридеру он не дублируется. Оба
             стоят перед содержимым условными соседями, а слот — в одной и той
             же обёртке в обоих видах (в панели она без коробки, в листе —
             колонка под шапкой). Так смена вида у открытого поповера патчит
             содержимое, а не пересоздаёт его: набранный поиск, фокус и
             пролистанный месяц переживают поворот телефона. Слот в двух ветках
             `v-if`/`v-else` дал бы два разных узла — и новое содержимое при
             каждой смене. -->
        <!-- Ручка — кнопка положения (L3-24g): нажатие и протяжку ведёт ядро
             (`controlSheet`). -->
        <button
          v-if="view.isSheet"
          type="button"
          :class="handle.className"
          :aria-expanded="handle.expanded"
          :aria-label="handle.label"
        >
          <span :class="handle.handleClassName" aria-hidden="true" />
        </button>
        <p
          v-if="view.isSheet && title.text !== null"
          :class="view.sheetTitleClassName"
          aria-hidden="true"
        >
          {{ title.text }}
        </p>
        <!-- Подписанный выход (K-09): видимой «Закрыть» у листа нет, а жест и
             затемнение скринридеру на таче недоступны. Кнопка скрыта визуально,
             но стоит в обходе и в дереве сразу после заголовка; нажатие — то же,
             что нажатие вне листа. -->
        <button
          v-if="view.isSheet"
          type="button"
          :class="view.sheetExitClassName"
          :aria-label="closeLabel"
          @click="emit('close', 'outside')"
        >
          <span aria-hidden="true">{{ SHEET_EXIT_GLYPH }}</span>
        </button>
        <div :class="view.bodyClassName">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
