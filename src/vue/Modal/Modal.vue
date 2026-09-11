<script setup lang="ts">
import {
  computed,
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
  isSheetLayout,
  playSheetExit,
  prefersReducedMotion,
  readSheetCeiling,
  resetSheetTransform,
  resolveModalView,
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
  expandLabel: 'Развернуть',
  collapseLabel: 'Свернуть',
});

const emit = defineEmits<{
  close: [];
}>();

const attrs = useAttrs();
const slots = useSlots();
const titleId = useId();
const subtitleId = useId();
const dialogRef = ref<HTMLDialogElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const grabberRef = ref<HTMLElement | null>(null);
const closing = ref(false);
const detent = ref<SheetDetent>('collapsed');
/** Высота свёрнутого листа: раскрытым её уже не измерить, а вернуться нужно в неё. */
let collapsedHeight = 0;
let detachDrag: (() => void) | null = null;
let cancelDetent: (() => void) | null = null;
let exitTimer: ReturnType<typeof setTimeout> | null = null;

/** Нажатие пришло на затемнение, а не в панель — см. `onBackdropMouseDown`. */
let pressedOnBackdrop = false;

/**
 * Какие группы подвала переданы. Отдельным состоянием, а не чтением `slots`
 * внутри `computed`: объект слотов нереактивен (в prod-сборке Vue это голый
 * `instance.slots`), и вид закешировал бы подвал первого рендера — слот,
 * появившийся позже (`<template v-if="…" #actions-start>`), остался бы без
 * подвала. `onBeforeUpdate` видит уже обновлённые слоты, и запись в нём не
 * заводит второго рендера: этот же рендер новое значение и заберёт.
 */
const readFooterSlots = () => ({
  actions: Boolean(slots.actions),
  actionsStart: Boolean(slots['actions-start']),
});
const footerSlots = shallowRef(readFooterSlots());
onBeforeUpdate(() => {
  footerSlots.value = readFooterSlots();
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveModalView({
    size: props.size,
    hasActions: footerSlots.value.actions,
    hasActionsStart: footerSlots.value.actionsStart,
    closing: closing.value,
    expanded: detent.value === 'expanded',
    className: consumerClass || undefined,
  });
});

/**
 * Описание потребителя не вытесняется подзаголовком, а дополняется им — как в
 * `Input`, где к чужому идентификатору так же приклеивается свой.
 */
const describedBy = computed(
  () =>
    [
      typeof attrs['aria-describedby'] === 'string' ? attrs['aria-describedby'] : undefined,
      props.subtitle ? subtitleId : undefined,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
);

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
    onDismiss: () => emit('close'),
    onDetent: (next, collapsed) => {
      collapsedHeight = collapsed;
      detent.value = next;
    },
  });
  syncModalDialog(dialogRef.value, props.open);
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
 * Закрытие листа проигрывает выезд вниз и только потом отдаёт диалог платформе.
 * У диалога по центру выхода нет: в прототипе анимируется лист, не модалка.
 */
const closeWithExit = (): void => {
  if (!isSheetLayout(grabberRef.value) || prefersReducedMotion()) {
    syncModalDialog(dialogRef.value, false);
    return;
  }
  closing.value = true;
  playSheetExit(panelRef.value);
  exitTimer = setTimeout(() => {
    exitTimer = null;
    closing.value = false;
    syncModalDialog(dialogRef.value, false);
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
      syncModalDialog(dialogRef.value, true);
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
  dialogRef.value?.removeEventListener('mousedown', onBackdropMouseDown);
  dialogRef.value?.removeEventListener('click', onBackdropClick);
  syncModalDialog(dialogRef.value, false);
});

/**
 * Esc закрывает диалог силами платформы, но состояние снаружи об этом не знает:
 * без синхронизации повторное открытие не сработает. Именно `cancel`, а не
 * `close`: `close` приходит и на программное закрытие — на то самое, которым
 * потребитель УЖЕ ответил на просьбу.
 */
const onCancel = (event: Event): void => {
  event.preventDefault();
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
    emit('close');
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
  <dialog ref="dialogRef" v-bind="rootAttrs" :aria-labelledby="titleId" @cancel="onCancel">
    <!-- Поверхность — на вложенной панели: у самого диалога не должно быть ни
         `backdrop-filter`, ни `transform` от `--mAnim`, иначе он становится
         содержащим блоком для портала списка `Select` (см. styles.scss). -->
    <div ref="panelRef" :class="view.panelClassName">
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
          <div>
            <h2 :id="titleId" :class="view.titleClassName">{{ title }}</h2>
            <!-- Подзаголовок описывает диалог, а не просто лежит в шапке: без
                 `aria-describedby` скринридер объявил бы одно имя, а почту
                 прочитал бы лишь при обходе содержимого. -->
            <p v-if="subtitle" :id="subtitleId" :class="view.subtitleClassName">{{ subtitle }}</p>
          </div>
          <button
            type="button"
            :class="view.closeClassName"
            :aria-label="closeLabel"
            @click="emit('close')"
          >
            <slot name="close-icon">✕</slot>
          </button>
        </div>

        <div :class="view.bodyClassName">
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
