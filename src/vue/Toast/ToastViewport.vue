<script setup lang="ts">
import { computed, normalizeClass, ref, useAttrs, watchPostEffect } from 'vue';
import { resolveToastViewportView, syncToastTopLayer } from '../../core';
import type { ToastItem, ToastViewportProps } from './model/types';
import Toast from './Toast.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ToastViewportProps>(), {
  position: 'bottom-right',
  exitingIds: () => new Set<string>(),
  enteringIds: () => new Set<string>(),
});

const emit = defineEmits<{
  dismiss: [id: string];
  /** Нажато действие тоста (`ToastQueue.runAction`). */
  action: [id: string];
  'expand-change': [id: string, expanded: boolean];
  pause: [id: string];
  resume: [id: string];
  'exit-complete': [id: string];
}>();

const attrs = useAttrs();

/**
 * Нажато действие: запустить и закрыть решает очередь (`ToastQueue.runAction`,
 * так делает `ToastProvider`). Уходящий тост ещё виден 150 мс — второе нажатие
 * не повторяет действие.
 */
const onAction = (item: ToastItem): void => {
  if (exitingSet.value.has(item.id)) {
    return;
  }
  emit('action', item.id);
};
const listRef = ref<HTMLElement | null>(null);

// Верхний слой — см. syncToastTopLayer: без него тост из модалки не виден.
//
// watchPostEffect, а не watch с immediate: у watch немедленный вызов случается
// при создании наблюдателя, то есть ДО первой отрисовки, и listRef там ещё
// пуст — попап не открылся бы вовсе. Post-эффект впервые срабатывает уже после
// монтирования и уравнивает адаптер с реактовским, где useEffect ведёт себя
// именно так. Случай не гипотетический: ToastViewport — публичный экспорт, и
// рендерить его сразу с непустым списком потребитель вправе.
//
// Ключ — состав идентификаторов, а не длина и не сам массив. Длина не меняется,
// когда в одном батче один тост ушёл и другой пришёл, — а заход в слой там нужен.
// Идентичность массива, наоборот, слишком чувствительна: потребитель вправе
// передавать items инлайном, и тогда эффект бил бы на каждый ре-рендер родителя.
const topLayerSignal = computed(() => props.items.map((item) => item.id).join(','));

watchPostEffect(() => {
  syncToastTopLayer(listRef.value, topLayerSignal.value !== '');
});

const asSet = (value: ReadonlySet<string> | string[] | undefined): Set<string> => {
  if (!value) {
    return new Set();
  }
  return value instanceof Set ? value : new Set(value);
};

const exitingSet = computed(() => asSet(props.exitingIds));
const enteringSet = computed(() => asSet(props.enteringIds));

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveToastViewportView({
    position: props.position,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    role: 'region',
    'aria-label': props.regionLabel,
    tabindex: -1,
  };
});

const resolveTitle = (title: string) => title || props.labels.defaultTitle;

const onKeyDown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') {
    return;
  }
  const active = props.items.filter((item) => !exitingSet.value.has(item.id));
  const top = active[active.length - 1];
  if (top) {
    emit('dismiss', top.id);
  }
};
</script>

<template>
  <ol ref="listRef" v-bind="rootAttrs" @keydown="onKeyDown">
    <Toast
      v-for="item in items"
      :key="item.id"
      :type="item.type"
      :title="resolveTitle(item.title)"
      :description="item.description"
      :expanded="item.expanded"
      :exiting="exitingSet.has(item.id)"
      :entering="enteringSet.has(item.id)"
      :close-label="labels.close"
      :expand-label="labels.expand"
      :collapse-label="labels.collapse"
      :action-label="item.action?.label"
      @action="onAction(item)"
      @close="emit('dismiss', item.id)"
      @expand-change="(expanded) => emit('expand-change', item.id, expanded)"
      @pause="emit('pause', item.id)"
      @resume="emit('resume', item.id)"
      @exit-complete="emit('exit-complete', item.id)"
    />
  </ol>
</template>
