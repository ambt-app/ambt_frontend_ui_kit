<script setup lang="ts">
import {
  computed,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
} from 'vue';
import { resolveModalView, syncModalDialog } from '../../core';
import type { ModalProps } from './model/types';

// Class потребителя мержится в ядре, последним в списке классов. С inheritAttrs
// по умолчанию Vue приклеил бы attrs.class к корню второй раз — раскладываем сами.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ModalProps>(), {
  size: 'default',
});

const emit = defineEmits<{
  close: [];
}>();

const attrs = useAttrs();
const slots = useSlots();
const titleId = useId();
const dialogRef = ref<HTMLDialogElement | null>(null);

/** Нажатие пришло на затемнение, а не в панель — см. `onBackdropMouseDown`. */
let pressedOnBackdrop = false;

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveModalView({
    size: props.size,
    hasActions: Boolean(slots.actions),
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
  };
});

// Открытие при монтировании — в onMounted, а не в immediate-watch: на момент
// setup ссылки на узел ещё нет, и диалог мигнул бы закрытым лишний тик.
onMounted(() => {
  dialogRef.value?.addEventListener('mousedown', onBackdropMouseDown);
  dialogRef.value?.addEventListener('click', onBackdropClick);
  syncModalDialog(dialogRef.value, props.open);
});

watch(
  () => props.open,
  (open) => {
    syncModalDialog(dialogRef.value, open);
  },
  { flush: 'post' },
);

/**
 * Диалог, размонтированный открытым, оставил бы страницу инертной: верхний слой
 * снимает не размонтирование узла, а `close()`.
 */
onBeforeUnmount(() => {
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
    <div :class="view.panelClassName">
      <div :class="view.grabberClassName">
        <span :class="view.handleClassName" />
      </div>

      <div :class="view.headerClassName">
        <h2 :id="titleId" :class="view.titleClassName">{{ title }}</h2>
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

      <div v-if="view.showActions" :class="view.actionsClassName">
        <slot name="actions" />
      </div>
    </div>
  </dialog>
</template>
