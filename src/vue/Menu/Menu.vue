<script setup lang="ts">
import { ArrowIcon } from '@ambt-app/icons/vue';
import {
  computed,
  nextTick,
  normalizeClass,
  onUpdated,
  provide,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
} from 'vue';
import {
  isMenuFocusLost,
  isMenuPoint,
  isSameMenuPlan,
  isTopOpenMenu,
  MENU_BACK_ATTRIBUTE,
  type MenuAnchorRectMemory,
  type MenuPlanPin,
  type MenuView,
  measureMenu,
  type PopoverPlan,
  raiseSelectDropdown,
  registerOpenMenu,
  rememberMenuAnchorRect,
  resolveMenuArrowTarget,
  resolveMenuInitialFocus,
  resolveMenuPanelStyle,
  resolveMenuPortalTarget,
  resolveMenuView,
  resolveSheetHandleView,
  shouldMenuCloseOnClick,
  shouldPopoverTakeEscape,
  shouldReturnPopoverFocus,
} from '../../core';
import ActionSheetItem from '../ActionSheet/ActionSheetItem.vue';
import Separator from '../Separator/Separator.vue';
import { useSheetControl } from '../shared/useSheetControl';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { MENU_PRESENTATION_KEY } from './lib/presentation';
import type { MenuCloseReason, MenuProps } from './model/types';

/**
 * Меню карточек: у кнопки «⋯» или в точке правого клика (прототип :800–814,
 * :2203–2219), лист снизу на узком экране (:1392–1409). Облик `toolbar` — меню
 * кнопки в шапке экрана: «Ещё ▾» и фильтр исполнителя (:450, :440) — панель 210
 * содержимого на --surface без заголовка; поведение то же.
 *
 * ## Закрытие немодальное
 *
 * Перехватчика во весь экран нет (прототип :1916). Нажатие мимо панели
 * закрывает меню и доходит до того, что под ним: щелчок по соседней карточке
 * открывает её, правый клик переносит меню к ней. Механика — выпадашки `Select`:
 * `mousedown` на документе, Esc в захвате, прокрутка вне панели. Нажатие на сам
 * якорь меню не закрывает: кнопка «⋯» переключает его своим обработчиком, и
 * двойное закрытие открыло бы меню заново (меню трекера, `Menu.tsx:171–173`).
 * У точки якоря нет — там закрывает любое нажатие мимо панели.
 *
 * ## Клавиатура только у якоря
 *
 * Открытое от якоря меню ставит фокус на первый доступный пункт, ↑↓ ходят по
 * кругу, Esc закрывает и возвращает фокус на якорь — перенос меню трекера
 * (`Menu.tsx:145–191`). Погашенный пункт в обходе, в отличие от трекера: стрелка
 * встаёт на него, скринридер читает «недоступно», а выбрать его нельзя (решение
 * владельца 14.09, WAI-ARIA APG; `MenuItem`). Сменилось содержимое (подменю), и
 * пункт с фокусом ушёл из документа — фокус снова на первом доступном пункте.
 * Меню в точке фокус не трогает и стрелок не слушает (решение владельца 14.09);
 * Esc закрывает и его.
 *
 * ## Подменю на месте
 *
 * Подменю подменяет содержимое той же панели (прототип :2368–2369): потребитель
 * меняет слот и заголовок и передаёт `@back`. Высота замеряется после каждого
 * обновления меню и на `resize`, так что панель встаёт по новой высоте. Сторону
 * и верх смена содержимого не меняет: шапка с «‹» остаётся на месте, как `l` и
 * `t` прототипа (`MenuPlanPin`).
 *
 * Слой и цель телепорта — те же, что у панели `Select`: ближайший `<dialog>` от
 * источника, иначе `body`, и верхний слой браузера (`popover="manual"`).
 *
 * Имя меню — заголовок шапки, пока он нарисован (`aria-labelledby`), иначе
 * `label`: так же называется лист (`ActionSheet`), и в подменю имя меняется
 * вместе с заголовком — «Перенести на доску», а не прежнее «Действия с задачей».
 * Панель облика `toolbar` заголовка не рисует и называется `label` всегда, в
 * подменю тоже; её лист заголовок рисует и называется им.
 */

// Атрибуты потребителя — на поверхность меню, `class` — через ядро.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenuProps>(), {
  title: undefined,
  onBack: undefined,
  backLabel: 'Back',
  note: undefined,
  presentation: 'auto',
  variant: 'context',
  align: 'end',
  alignTo: null,
  closeLabel: 'Close',
  expandLabel: 'Expand',
  collapseLabel: 'Collapse',
});
const emit = defineEmits<{
  /**
   * Просьба закрыться: `outside`, `escape`, `scroll`, `select`. Закрывает
   * потребитель, переводя `open` в `false`.
   */
  close: [reason: MenuCloseReason];
}>();
const attrs = useAttrs();
const slots = useSlots();
const noteId = useId();
const titleId = useId();

/** Поверхность с пунктами: панель или обёртка листа. */
const panelRef = ref<HTMLElement | null>(null);
/** Слой листа с затемнением. У панели слоя нет. */
const layerRef = ref<HTMLElement | null>(null);
const portalTarget = ref<HTMLElement | null>(null);
const plan = ref<PopoverPlan | null>(null);
/** Сторона и верх первого плана открытия — перемеры содержимого их держат. */
let pin: MenuPlanPin | null = null;
/** Последний прямоугольник якоря — план не уводит панель в угол, когда якорь сняли. */
let rectMemory: MenuAnchorRectMemory | null = null;
/** Якорь, для которого фокус этого открытия уже поставлен. */
let focusedAnchor: HTMLElement | null = null;
/** На прошлом обновлении фокус был в меню — см. `refocusIfLost`. */
let focusInside = false;

// Вид по ширине окна — только у `auto`: заданному виду медиазапрос не нужен.
const resolved = useSheetPresentation(() => props.presentation);
provide(MENU_PRESENTATION_KEY, resolved);

const shown = computed(() => props.open && props.anchor !== null);
const anchorElement = computed(() =>
  props.anchor !== null && !isMenuPoint(props.anchor) ? props.anchor : null,
);
/** Клавиатурное ли меню: открыто от якоря. */
const keyboard = computed(() => shown.value && anchorElement.value !== null);

// Слоты нереактивны: наличие заголовка и пояснения читается на каждом рендере,
// а не кешируется — подменю приносит пояснение слотом, и кеш его бы не увидел.
const hasTitle = (): boolean =>
  Boolean(slots.title) || (props.title !== undefined && props.title !== '');
/**
 * Слот `#sheetHeader` — содержимое листа между заголовком и списком, вне
 * `role="menu"` (AMBT-402): то же, что проп `sheetHeader` React-адаптера.
 */
const hasSheetHeader = (): boolean => Boolean(slots.sheetHeader);
const hasNote = (): boolean =>
  Boolean(slots.note) || (props.note !== undefined && props.note !== '');

// Положение листа, ручка и смахивание (L3-15, L3-24g). Смахнутый лист
// закрывается с той же причиной, что нажатие на затемнение.
const detent = useSheetControl({
  active: () => shown.value && resolved.value === 'sheet',
  layer: layerRef,
  onDismiss: () => emit('close', 'outside'),
});

const handle = computed(() =>
  resolveSheetHandleView({
    detent: detent.value,
    expandLabel: props.expandLabel,
    collapseLabel: props.collapseLabel,
  }),
);

const view = (): MenuView => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveMenuView({
    presentation: resolved.value,
    variant: props.variant,
    hasTitle: hasTitle(),
    hasBack: props.onBack !== undefined,
    hasNote: hasNote(),
    className: consumerClass || undefined,
    detent: detent.value,
  });
};

const surfaceAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const panelStyle = computed(() => resolveMenuPanelStyle(plan.value));
const backAttribute = { [MENU_BACK_ATTRIBUTE]: '' };

/**
 * Перезамер панели. Одинаковый план не кладётся — лишнего обновления нет.
 * `fresh` — план с нуля (изменение окна): сторона выбирается заново, а смена
 * содержимого держит сторону и верх прошлого плана.
 */
const measure = (fresh = false): void => {
  const anchor = props.anchor;
  const panel = panelRef.value;
  if (!shown.value || anchor === null) {
    return;
  }
  if (!panel || resolved.value === 'sheet') {
    // Лист якорь не мерит, но помнит: на 768 он становится панелью, а якорь к
    // этому обновлению мог уйти из документа вместе со старым деревом страницы.
    rectMemory = rememberMenuAnchorRect(anchor, rectMemory, props.alignTo);
    return;
  }
  const measured = measureMenu(anchor, panel, {
    pin: fresh ? null : pin,
    rectMemory,
    variant: props.variant,
    align: props.align,
    alignTo: props.alignTo,
  });
  pin = measured.pin;
  rectMemory = measured.rectMemory;
  if (!isSameMenuPlan(plan.value, measured.plan)) {
    plan.value = measured.plan;
  }
};

/**
 * Фокус на первый доступный пункт — у меню от якоря. После замера и патча: до
 * него панель скрыта (`visibility: hidden`), а скрытый элемент фокус не
 * принимает. `preventScroll` — фокус не должен прокрутить страницу: прокрутка
 * закрыла бы меню тем же жестом, которым его открыли.
 */
const focusInitial = (): void => {
  const panel = panelRef.value;
  const anchor = anchorElement.value;
  if (!keyboard.value || anchor === null || focusedAnchor === anchor || !panel) {
    return;
  }
  if (resolved.value === 'panel' && plan.value === null) {
    return;
  }
  focusedAnchor = anchor;
  resolveMenuInitialFocus(panel)?.focus({ preventScroll: true });
  focusInside = panel.contains(document.activeElement);
};

/**
 * Фокус, потерянный вместе с пунктом, возвращается на первый пункт: подменю
 * подменяет пункты, и браузер отдаёт фокус `body`. Только если на прошлом
 * обновлении фокус был в меню — увёл его человек сам (Tab), не отнимаем.
 *
 * Лист на 768 становится панелью — пункты тоже новые, но в первом патче панель
 * ещё без координат (`visibility: hidden`), и скрытый пункт фокус не примет.
 * Смотрим на DOM, а не на `plan`: замер кладёт план раньше патча. Пока панель
 * скрыта, ждём, и отметку «фокус был в меню» не сбрасываем.
 */
const refocusIfLost = (): void => {
  const panel = panelRef.value;
  if (!keyboard.value || focusedAnchor === null || !panel || panel.style.visibility === 'hidden') {
    return;
  }
  if (focusInside && isMenuFocusLost(panel)) {
    resolveMenuInitialFocus(panel)?.focus({ preventScroll: true });
  }
  focusInside = panel.contains(document.activeElement);
};

/**
 * Цель телепорта, слой и замер: при открытии, смене источника и вида.
 * nextTick обязателен — до него телепорт ещё не вставил поверхность.
 */
const sync = async (): Promise<void> => {
  if (!shown.value || props.anchor === null) {
    plan.value = null;
    pin = null;
    rectMemory = null;
    portalTarget.value = null;
    focusedAnchor = null;
    focusInside = false;
    return;
  }
  portalTarget.value = resolveMenuPortalTarget(props.anchor);
  await nextTick();
  if (!shown.value) {
    return;
  }
  // В верхний слой — до замера. У листа поднимается слой целиком: затемнение
  // обязано лечь поверх страницы.
  raiseSelectDropdown(resolved.value === 'sheet' ? layerRef.value : panelRef.value);
  if (resolved.value === 'sheet') {
    plan.value = null;
    pin = null;
  }
  measure();
  await nextTick();
  focusInitial();
};

watch([shown, () => props.anchor, resolved], sync, { immediate: true });

// Содержимое приходит слотами, и любая его смена — обновление меню: подменю
// вместо списка, пояснение у списка досок. Замер дёшев, одинаковый план не
// кладётся, так что цикла нет.
onUpdated(() => {
  measure();
  refocusIfLost();
});

/**
 * Нажатие мимо закрывает и дальше идёт своим путём: ни отмены, ни остановки.
 * У листа «внутри» только сам лист: нажатие на затемнение закрывает — у
 * затемнения прототипа нет `stopDD` (:1393), и нажатие любой кнопкой доходит до
 * `_ddDoc` (:1916); так же закрывало меню трекера (`Menu.tsx:173`). Щелчок по
 * затемнению-кнопке остаётся путём клавиатуры.
 */
const onDocumentMouseDown = (event: MouseEvent): void => {
  const target = event.target as Node | null;
  if (target === null || panelRef.value?.contains(target)) {
    return;
  }
  if (anchorElement.value?.contains(target)) {
    return;
  }
  emit('close', 'outside');
};

/**
 * Esc — в захвате на документе и с `preventDefault`, как у списка `Select`:
 * шторка пропускает обработанное нажатие (1674fde), модалка с меню внутри не
 * закрывается тем же нажатием. Чужая модалка поверх меню Esc забирает себе. Из
 * двух открытых меню Esc берёт последнее (`registerOpenMenu`).
 */
const openToken = {};
const onDocumentEscape = (event: KeyboardEvent): void => {
  const within = panelRef.value ?? layerRef.value;
  if (!within || !isTopOpenMenu(openToken) || !shouldPopoverTakeEscape(event, within)) {
    return;
  }
  event.preventDefault();
  // Снятому с документа якорю фокус не отдать — он упал бы в `body`.
  if (anchorElement.value?.isConnected) {
    anchorElement.value.focus();
  }
  emit('close', 'escape');
};

/** Стрелки — только у меню от якоря. */
const onDocumentArrow = (event: KeyboardEvent): void => {
  const anchor = anchorElement.value;
  const panel = panelRef.value;
  if (anchor === null || !panel) {
    return;
  }
  const target = resolveMenuArrowTarget(event, panel, anchor);
  if (!target) {
    return;
  }
  event.preventDefault();
  target.focus();
  focusInside = true;
};

/**
 * Прокрутка страницы уводит карточку из-под панели — закрываем (:1924).
 * Прокрутка в самой панели не закрывает, лист остаётся (там же).
 */
const onWindowScroll = (event: Event): void => {
  if (resolved.value === 'sheet' || panelRef.value?.contains(event.target as Node)) {
    return;
  }
  emit('close', 'scroll');
};

// Изменение окна — перезамер, а не закрытие (конвенция кита). Новая раскладка,
// а не смена содержимого: план с нуля.
const onWindowResize = (): void => measure(true);

/**
 * Размер самой панели — `ResizeObserver`. Содержимое меняется и без обновления
 * меню: дочерний компонент сам дозагрузил пункты (подменю досок со своим
 * запросом), а `onUpdated` меню на обновление потомка не срабатывает — панель
 * ушла бы низом за край окна. Это смена содержимого: сторона и верх держатся
 * (`MenuPlanPin`). Перестановка панели по новому плану даёт тот же план — цикла
 * нет. Без `ResizeObserver` (jsdom) остаётся замер после обновления.
 */
watch(
  [shown, resolved, panelRef],
  ([isShown, presentation, panel], _previous, onCleanup) => {
    if (!isShown || presentation === 'sheet' || !panel || typeof ResizeObserver !== 'function') {
      return;
    }
    const observer = new ResizeObserver(() => measure());
    observer.observe(panel);
    onCleanup(() => observer.disconnect());
  },
  { flush: 'post' },
);

watch(
  shown,
  (isShown, _previous, onCleanup) => {
    if (!isShown) {
      return;
    }
    const unregister = registerOpenMenu(openToken);
    document.addEventListener('mousedown', onDocumentMouseDown);
    document.addEventListener('keydown', onDocumentEscape, true);
    document.addEventListener('keydown', onDocumentArrow);
    window.addEventListener('scroll', onWindowScroll, true);
    window.addEventListener('resize', onWindowResize);
    onCleanup(() => {
      unregister();
      document.removeEventListener('mousedown', onDocumentMouseDown);
      document.removeEventListener('keydown', onDocumentEscape, true);
      document.removeEventListener('keydown', onDocumentArrow);
      window.removeEventListener('scroll', onWindowScroll, true);
      window.removeEventListener('resize', onWindowResize);
    });
  },
  { immediate: true },
);

/**
 * Выбор пункта: щелчок доходит сюда после обработчика пункта.
 *
 * `@contextmenu.prevent` на панели и слое листа в шаблоне: системное меню
 * браузера поверх своего не нужно. Отступление от прототипа (ADR-032, решение 3)
 * — требование задания роли: у панели :801 обработчика нет, и правый клик по
 * пункту открывал системное меню поверх контекстного.
 */
const onSurfaceClick = (event: MouseEvent): void => {
  const panel = panelRef.value;
  if (panel && shouldMenuCloseOnClick(event, panel)) {
    emit('close', 'select');
  }
};

/**
 * Возврат фокуса на якорь после закрытия — у меню от якоря, как у `Popover`
 * (`shouldReturnPopoverFocus`). Выбор пункта с клавиатуры снимает пункт с
 * фокусом вместе с панелью, и фокус падал в `body`: следующий Tab шёл от места
 * портала в конце документа, а не от карточки. Только если фокус потерян:
 * модалка, которую открыл пункт, или поле, по которому щёлкнули мимо, свой
 * фокус оставляют. Esc возвращает фокус сам, до закрытия. Меню в точке фокуса не
 * касается (решение владельца 14.09), снятому с документа якорю его не отдать.
 * `preventScroll` — закрытие прокруткой не должно дёрнуть страницу обратно.
 * Проверка — после патча: к этому моменту панель снята.
 */
watch(
  [shown, anchorElement],
  ([isShown, anchor], _previous, onCleanup) => {
    if (!isShown || anchor === null) {
      return;
    }
    onCleanup(() => {
      void nextTick(() => {
        if (anchor.isConnected && shouldReturnPopoverFocus(anchor)) {
          anchor.focus({ preventScroll: true });
        }
      });
    });
  },
  { immediate: true },
);

// Ветки листа и панели в шаблоне — два `v-if`, а не `v-if` / `v-else`:
// комментарий biome-ignore перед `v-else` dev-компилятор кладёт внутрь ветки, и
// та становится фрагментом прямо в цели телепорта. Снять такой фрагмент из уже
// очищенной цели Vue не может (TypeError на `nextSibling`).
const onBackClick = (): void => {
  props.onBack?.();
};
</script>

<template>
  <Teleport v-if="portalTarget" :to="portalTarget">
    <!-- biome-ignore lint/a11y/noStaticElementInteractions: обработчик только гасит системное меню браузера над листом, действия у слоя нет -->
    <div
      v-if="shown && resolved === 'sheet'"
      ref="layerRef"
      :class="view().sheetLayerClassName"
      @contextmenu.prevent
    >
      <button
        type="button"
        :class="view().sheetBackdropClassName"
        :aria-label="closeLabel"
        @click="emit('close', 'outside')"
      />
      <!-- biome-ignore lint/a11y/noStaticElementInteractions: щелчок всплывает сюда от пунктов листа — это выбор, клавиатура выбирает пункт Enter'ом на нём самом -->
      <!-- biome-ignore lint/a11y/useKeyWithClickEvents: см. строку выше — у обёртки своего действия нет -->
      <div ref="panelRef" :class="view().sheetClassName" @click="onSurfaceClick">
        <!-- Лист — классы `ActionSheet`, а не сам компонент (как у `Select` и
             поповера, ADR-058): ручка — кнопка положения (L3-24g), а кнопке
             внутри `role="menu"` не место. Ручка и заголовок стоят над списком,
             вне роли; заголовок по-прежнему называет меню. -->
        <div :class="view().sheetRootClassName">
          <button
            type="button"
            :class="handle.className"
            :aria-expanded="handle.expanded"
            :aria-label="handle.label"
          >
            <span :class="handle.handleClassName" aria-hidden="true" />
          </button>
          <p v-if="view().showTitle" :id="titleId" :class="view().sheetTitleClassName">
            <slot name="title">{{ title }}</slot>
          </p>
          <div v-if="hasSheetHeader()" :class="view().sheetHeaderClassName">
            <slot name="sheetHeader" />
          </div>
          <div
            v-bind="surfaceAttrs"
            :class="view().sheetListClassName"
            role="menu"
            :aria-label="view().showTitle ? undefined : label"
            :aria-labelledby="view().showTitle ? titleId : undefined"
            :aria-describedby="hasNote() ? noteId : undefined"
          >
            <ActionSheetItem
              v-if="onBack !== undefined"
              v-bind="backAttribute"
              @click="onBackClick"
            >
              <template #icon>
                <ArrowIcon aria-hidden="true" :class="view().sheetBackIconClassName" />
              </template>
              {{ backLabel }}
            </ActionSheetItem>
            <slot />
            <div v-if="hasNote()" :id="noteId" :class="view().sheetNoteClassName">
              <slot name="note">{{ note }}</slot>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- biome-ignore lint/a11y/useKeyWithClickEvents: щелчок всплывает сюда от пунктов — это выбор; клавиатура выбирает Enter'ом на самом пункте, стрелки слушает документ -->
    <div
      v-if="shown && resolved === 'panel'"
      v-bind="surfaceAttrs"
      ref="panelRef"
      :class="view().panelClassName"
      :style="panelStyle"
      role="menu"
      :aria-label="view().showTitle ? undefined : label"
      :aria-labelledby="view().showTitle ? titleId : undefined"
      :aria-describedby="hasNote() ? noteId : undefined"
      @click="onSurfaceClick"
      @contextmenu.prevent
    >
      <div v-if="view().showHeader" :class="view().headerClassName">
        <button
          v-if="view().showBack"
          v-bind="backAttribute"
          type="button"
          role="menuitem"
          :class="view().backClassName"
          :aria-label="backLabel"
          @click="onBackClick"
        >
          ‹
        </button>
        <span v-if="view().showTitle" :id="titleId" :class="view().titleClassName">
          <slot name="title">{{ title }}</slot>
        </span>
      </div>
      <slot />
      <template v-if="view().showNote">
        <Separator />
        <div :id="noteId" :class="view().noteClassName">
          <slot name="note">{{ note }}</slot>
        </div>
      </template>
    </div>
  </Teleport>
</template>
