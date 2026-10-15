<script setup lang="ts">
import {
  computed,
  nextTick,
  normalizeClass,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  ref,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watch,
} from 'vue';
import {
  createSheetDrag,
  focusModalOnOpen,
  isSheetLayout,
  type ModalOverflowState,
  observeModalOverflow,
  playSheetExit,
  prefersReducedMotion,
  readSheetCeiling,
  resetSheetTransform,
  resolveModalView,
  returnModalFocus,
  SHEET_EXIT_MS,
  type SheetDetent,
  syncModalDialog,
  toggleSheetDetent,
} from '../../core';
import type { ModalProps } from './model/types';

// Class потребителя мержится в ядре, последним в списке классов. С inheritAttrs
// по умолчанию Vue приклеил бы attrs.class к корню второй раз — раскладываем сами.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ModalProps>(), {
  size: 'default',
  sheetActions: 'end',
  metaTone: 'muted',
  expandLabel: 'Развернуть',
  collapseLabel: 'Свернуть',
  initialFocus: null,
  returnFocus: null,
  busy: false,
  replaced: false,
});

const emit = defineEmits<{
  /**
   * Просьба закрыть: крестик, Esc, затемнение, протяжка листа вниз — и диалог,
   * который платформа закрыла сама (повторный Esc без активации пользователя).
   */
  close: [];
  /**
   * Окно закрыто: лист доехал вниз (или выезда не было) и диалог отдан платформе.
   * Потребитель обнуляет своё состояние здесь, а не по `close`: на мобиле лист
   * уезжает ещё 210мс, и всё это время содержимое на экране (решение владельца
   * 15.09, В-4). Не приходит, если `open` вернулся раньше, и при размонтировании.
   */
  exited: [];
}>();

const attrs = useAttrs();
const slots = useSlots();
const titleId = useId();
const subtitleId = useId();
const descriptionId = useId();
const dialogRef = ref<HTMLDialogElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const grabberRef = ref<HTMLElement | null>(null);
const bodyRef = ref<HTMLElement | null>(null);
const closing = ref(false);
const overflow = shallowRef<ModalOverflowState>({ overflow: false, end: true });
const detent = ref<SheetDetent>('collapsed');
/** Высота свёрнутого листа: раскрытым её уже не измерить, а вернуться нужно в неё. */
let collapsedHeight = 0;
let detachDrag: (() => void) | null = null;
let cancelDetent: (() => void) | null = null;
let exitTimer: ReturnType<typeof setTimeout> | null = null;
let detachOverflow: (() => void) | null = null;

/** Нажатие пришло на затемнение, а не в панель — см. `onBackdropMouseDown`. */
let pressedOnBackdrop = false;
/**
 * Кит показал окно и ещё не отдал его: от `showModal()` до `exited`. Снимается
 * раньше собственного `close()`, поэтому `close` от кита отличим от чужого — см.
 * `onDialogClose`.
 */
let shown = false;

/**
 * Какие слоты переданы. Отдельным состоянием, а не чтением `slots` внутри
 * `computed`: объект слотов нереактивен (в prod-сборке Vue это голый
 * `instance.slots`), и вид закешировал бы слоты первого рендера — слот,
 * появившийся позже (`<template v-if="…" #actions-start>`), остался бы без
 * своего узла. `onBeforeUpdate` видит уже обновлённые слоты, и запись в нём не
 * заводит второго рендера: этот же рендер новое значение и заберёт.
 */
const readSlots = () => ({
  actions: Boolean(slots.actions),
  actionsStart: Boolean(slots['actions-start']),
  meta: Boolean(slots.meta),
  description: Boolean(slots.description),
  closeText: Boolean(slots['close-text']),
});
const passedSlots = shallowRef(readSlots());
onBeforeUpdate(() => {
  passedSlots.value = readSlots();
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveModalView({
    size: props.size,
    sheetActions: props.sheetActions,
    hasActions: passedSlots.value.actions,
    hasActionsStart: passedSlots.value.actionsStart,
    hasMeta: passedSlots.value.meta,
    metaTone: props.metaTone,
    hasDescription: passedSlots.value.description,
    // Слот перекрывает проп, но для вида важно одно: подпись есть хоть откуда-то.
    hasCloseText: passedSlots.value.closeText || Boolean(props.closeText),
    busy: props.busy,
    overflow: overflow.value.overflow,
    overflowEnd: overflow.value.end,
    closing: closing.value,
    expanded: detent.value === 'expanded',
    className: consumerClass || undefined,
  });
});

/**
 * Знак кнопки закрытия: «×» кадра A2 при подписи, прежний «✕» кита без неё — у
 * голого крестика носителя в прототипе нет вовсе, и менять его вид минорным
 * обновлением незачем. Слот `close-icon` умолчание перекрывает.
 */
const defaultCloseIcon = computed(() => (view.value.showCloseText ? '×' : '✕'));

/**
 * Описание потребителя не вытесняется подзаголовком и описанием кита, а
 * дополняется ими — как в `Input`, где к чужому идентификатору так же
 * приклеивается свой. Порядок — порядок чтения: шапка, затем тело.
 */
const describedBy = computed(
  () =>
    [
      typeof attrs['aria-describedby'] === 'string' ? attrs['aria-describedby'] : undefined,
      props.subtitle ? subtitleId : undefined,
      passedSlots.value.description ? descriptionId : undefined,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
);

/** Просьба закрыть, которую занятое окно не принимает (В-5). */
const requestClose = (): void => {
  if (!props.busy) {
    emit('close');
  }
};

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    'aria-describedby': describedBy.value,
  };
});

// Открытие при монтировании — в onMounted, а не в immediate-watch: на момент
// setup ссылки на узел ещё нет, и диалог мигнул бы закрытым лишний тик.
onMounted(() => {
  dialogRef.value?.addEventListener('mousedown', onBackdropMouseDown);
  dialogRef.value?.addEventListener('click', onBackdropClick);
  detachDrag = createSheetDrag(panelRef.value, {
    isSheet: () => isSheetLayout(grabberRef.value),
    grabZone: () => grabberRef.value?.getBoundingClientRect().height ?? 0,
    detent: () => detent.value,
    ceiling: () => readSheetCeiling(dialogRef.value, panelRef.value),
    collapsed: () => collapsedHeight,
    onDismiss: requestClose,
    onDetent: (next, collapsed) => {
      collapsedHeight = collapsed;
      detent.value = next;
    },
  });
  detachOverflow = observeModalOverflow(bodyRef.value, (state) => {
    overflow.value = state;
  });
  if (props.open) {
    openDialog();
  }
});

/**
 * Нажатие на ручку — тот же переход между положениями, что и жест. Нужен не
 * только для мыши: жест недоступен ни с клавиатуры, ни скринридеру, а другого
 * органа у листа нет.
 */
const onToggleDetent = (): void => {
  const result = toggleSheetDetent({
    panel: panelRef.value,
    dialog: dialogRef.value,
    detent: detent.value,
    collapsedHeight,
  });
  cancelDetent?.();
  cancelDetent = result.cancel;
  collapsedHeight = result.collapsedHeight;
  detent.value = result.detent;
};

/**
 * Открыть диалог и поставить фокус. Фокус — только на настоящем открытии:
 * вернулся `open` посреди выезда — диалог и не закрывался, и фокус человека
 * трогать нельзя.
 */
function openDialog(): void {
  const dialog = dialogRef.value;
  const opening = dialog !== null && !dialog.open;
  syncModalDialog(dialog, true);
  if (opening) {
    shown = true;
    focusOnOpen();
  }
}

/**
 * Фокус при открытии. Элемент из пропа может опоздать: поле под `v-if="open"`
 * получает ссылку в той же пачке post-колбэков, где отрабатывает `watch(open)`, а
 * родитель отрендерился раньше и передал в `initialFocus` ещё `null`. После
 * `nextTick` родитель перерисован — проп читается снова, и фокус переносится,
 * если его с тех пор никто не трогал. В React такого нет: `RefObject` читается в
 * эффекте, когда ссылка уже привязана.
 */
function focusOnOpen(): void {
  const target = props.initialFocus;
  const focus = (initialFocus: typeof target): void => {
    focusModalOnOpen({ panel: panelRef.value, body: bodyRef.value, initialFocus });
  };
  focus(target);
  if (typeof target === 'string' || target?.isConnected) {
    return;
  }
  const activeElement = () => panelRef.value?.ownerDocument.activeElement;
  const placed = activeElement();
  void nextTick(() => {
    const late = props.initialFocus;
    if (
      late &&
      late !== target &&
      typeof late !== 'string' &&
      dialogRef.value?.open &&
      activeElement() === placed
    ) {
      focus(late);
    }
  });
}

/** Диалог отдан платформе: вернуть фокус и сообщить, что окно ушло. */
const finishClose = (): void => {
  if (!shown) {
    return;
  }
  shown = false;
  syncModalDialog(dialogRef.value, false);
  returnModalFocus(props.returnFocus);
  emit('exited');
};

/**
 * Закрытие листа проигрывает выезд вниз и только потом отдаёт диалог платформе.
 * У диалога по центру выхода нет: в прототипе анимируется лист, не модалка. У
 * окна, закрытого заменой, выхода нет тоже.
 */
const closeWithExit = (): void => {
  // Диалог уже закрыла платформа (`onDialogClose`): уезжать нечему.
  if (
    props.replaced ||
    !dialogRef.value?.open ||
    !isSheetLayout(grabberRef.value) ||
    prefersReducedMotion()
  ) {
    finishClose();
    return;
  }
  closing.value = true;
  playSheetExit(panelRef.value);
  exitTimer = setTimeout(() => {
    exitTimer = null;
    closing.value = false;
    finishClose();
    resetSheetTransform(panelRef.value);
  }, SHEET_EXIT_MS - 10);
};

watch(
  () => props.open,
  (open) => {
    if (open) {
      if (exitTimer !== null) {
        clearTimeout(exitTimer);
        exitTimer = null;
      }
      closing.value = false;
      // Лист всегда открывается свёрнутым: раскрытие — намерение пользователя,
      // а не состояние, которое компонент помнит между показами.
      detent.value = 'collapsed';
      collapsedHeight = 0;
      cancelDetent?.();
      cancelDetent = null;
      resetSheetTransform(panelRef.value);
      openDialog();
      return;
    }
    closeWithExit();
  },
  { flush: 'post' },
);

/**
 * Диалог, размонтированный открытым, оставил бы страницу инертной: верхний слой
 * снимает не размонтирование узла, а `close()`.
 */
onBeforeUnmount(() => {
  if (exitTimer !== null) {
    clearTimeout(exitTimer);
  }
  cancelDetent?.();
  detachDrag?.();
  detachOverflow?.();
  dialogRef.value?.removeEventListener('mousedown', onBackdropMouseDown);
  dialogRef.value?.removeEventListener('click', onBackdropClick);
  // Закрытие размонтированием — своё: слушатель `close` на узле ещё жив.
  shown = false;
  syncModalDialog(dialogRef.value, false);
});

/**
 * Esc закрывает диалог силами платформы, но состояние снаружи об этом не знает:
 * без синхронизации повторное открытие не сработает. Именно `cancel`, а не
 * `close`: `close` приходит и на программное закрытие — на то самое, которым
 * потребитель УЖЕ ответил на просьбу. Занятое окно Esc гасит, но не закрывает.
 */
const onCancel = (event: Event): void => {
  event.preventDefault();
  requestClose();
};

/**
 * Диалог закрыли помимо кита, пока окно у потребителя открыто. `preventDefault` в
 * `onCancel` спасает не всегда: без активации пользователя между запросами
 * Chromium (CloseWatcher) шлёт `cancel` некапельным и закрывает диалог сам —
 * хватает двух-трёх Esc подряд. `open` снаружи остался бы true: окно не открыть
 * тем же действием, а `exited` не пришёл бы вовсе.
 *
 * Занятое окно показывается снова — Esc его не закрывает (В-5). Свободное просит
 * закрыть, и `exited` придёт, когда `open` упадёт. Своё закрытие кит узнаёт по
 * `shown`, окно на выезде — по `open`: просьба закрыть уже отправлена.
 */
const onDialogClose = (): void => {
  const dialog = dialogRef.value;
  if (!dialog || dialog.open || !shown || !props.open) {
    return;
  }
  if (props.busy) {
    openDialog();
    return;
  }
  emit('close');
};

/**
 * Клик мимо панели закрывает: у `<dialog>` подложка — это его собственный
 * `::backdrop`, поэтому клик по ней приходит на сам диалог, а не на обёртку.
 *
 * Слушатель вешается вручную, а не через `@click` в шаблоне: правило
 * `useKeyWithClickEvents` требует рядом клавиатурный обработчик, а его здесь
 * нет и быть не должно — клавиатурный путь у диалога это Esc, и его отдаёт
 * платформа событием `cancel`. Подавитель же пришлось бы ставить комментарием
 * перед корнем шаблона, а комментарий делает компонент фрагментом: в dev у него
 * появился бы второй корневой узел, в prod исчез — и `wrapper.element` у
 * потребителя означал бы разное в разных сборках.
 */
const onBackdropClick = (event: MouseEvent): void => {
  const startedOnBackdrop = pressedOnBackdrop;
  pressedOnBackdrop = false;
  if (startedOnBackdrop && event.target === dialogRef.value) {
    requestClose();
  }
};

/**
 * Одного `click` мало. Если выделять текст в форме и отпустить кнопку над
 * затемнением, браузер шлёт `click` ближайшему общему предку нажатия и
 * отпускания — то есть самому диалогу, и модалка закрылась бы вместе с
 * набранным. Поэтому закрываем, только если и нажатие было на затемнении.
 */
const onBackdropMouseDown = (event: MouseEvent): void => {
  pressedOnBackdrop = event.target === dialogRef.value;
};
</script>

<template>
  <dialog
    ref="dialogRef"
    v-bind="rootAttrs"
    :aria-labelledby="titleId"
    @cancel="onCancel"
    @close="onDialogClose"
  >
    <!-- Поверхность — на вложенной панели: у самого диалога не должно быть ни
         `backdrop-filter`, ни `transform` от `--mAnim`, иначе он становится
         содержащим блоком для портала списка `Select` (см. styles.scss). -->
    <!-- `tabindex="-1"` — место фокуса при открытии (`focusModalOnOpen`). -->
    <div ref="panelRef" :class="view.panelClassName" tabindex="-1">
      <button
        ref="grabberRef"
        type="button"
        :class="view.grabberClassName"
        :aria-expanded="detent === 'expanded'"
        :aria-label="detent === 'expanded' ? collapseLabel : expandLabel"
        @click="onToggleDetent"
      >
        <span :class="view.handleClassName" />
      </button>

      <div :class="view.scrollClassName">
        <div :class="view.headerClassName">
          <div :class="view.headingClassName">
            <h2 :id="titleId" :class="view.titleClassName">{{ title }}</h2>
            <!-- Подзаголовок описывает диалог, а не просто лежит в шапке: без
                 `aria-describedby` скринридер объявил бы одно имя, а почту
                 прочитал бы лишь при обходе содержимого. -->
            <p v-if="subtitle" :id="subtitleId" :class="view.subtitleClassName">{{ subtitle }}</p>
          </div>
          <span v-if="view.showMeta" :class="view.metaClassName"><slot name="meta" /></span>
          <!-- Имя кнопки всегда даёт `closeLabel`: знак от скринридера скрыт, и
               подпись имя не заменяет — потому она и обязана в него входить
               (WCAG 2.5.3). -->
          <button
            type="button"
            :class="view.closeClassName"
            :aria-label="closeLabel"
            :disabled="busy"
            @click="emit('close')"
          >
            <!-- Пробел между подписью и знаком — из «Закрыть ×» кадра A2 (:1677), и
                 он интерполяцией: обычный пробельный узел последним ребёнком
                 компилятор Vue выбрасывает, и подпись слиплась бы со знаком. -->
            <template v-if="view.showCloseText">
              <slot name="close-text">{{ closeText }}</slot>{{ ' ' }}
            </template>
            <span aria-hidden="true"><slot name="close-icon">{{ defaultCloseIcon }}</slot></span>
          </button>
        </div>

        <div ref="bodyRef" :class="view.bodyClassName">
          <div v-if="view.showDescription" :id="descriptionId" :class="view.descriptionClassName">
            <slot name="description" />
          </div>
          <slot />
        </div>
      </div>

      <!-- [левая группа][распорка][кнопки] — ряд подвала прототипа (:1188–1192). -->
      <div v-if="view.showActions" :class="view.actionsClassName">
        <template v-if="view.showActionsStart">
          <div :class="view.actionsStartClassName">
            <slot name="actions-start" />
          </div>
          <span :class="view.actionsSpacerClassName" />
        </template>
        <slot name="actions" />
      </div>
    </div>
  </dialog>
</template>
