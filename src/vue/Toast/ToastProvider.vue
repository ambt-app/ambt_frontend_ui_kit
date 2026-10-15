<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { TOAST_DISMISS_EVENT, TOAST_SHOW_EVENT, type ToastItem, ToastQueue } from '../../core';
import type { ToastProviderProps } from './model/types';
import ToastViewport from './ToastViewport.vue';

const props = withDefaults(defineProps<ToastProviderProps>(), {
  position: 'bottom-right',
  duration: 5000,
  maxVisible: 3,
});

const PROVIDER_FLAG = '__AMBT_TOAST_PROVIDER__';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type ProviderFlagWindow = Window & { [PROVIDER_FLAG]?: boolean };
type VisibleToast = ToastItem & { exiting?: boolean };

const visible = ref<VisibleToast[]>([]);
const queue = shallowRef<ToastQueue | null>(null);

const exitingIds = computed(
  () => new Set(visible.value.filter((item) => item.exiting).map((item) => item.id)),
);
const enteringIds = computed(
  () => new Set(visible.value.filter((item) => !item.exiting).map((item) => item.id)),
);

const syncFromQueue = (next: ToastItem[]) => {
  const prev = visible.value;
  const nextIds = new Set(next.map((item) => item.id));
  const reduceMotion = prefersReducedMotion();

  const stillExiting = prev.filter((item) => item.exiting && !nextIds.has(item.id));
  const newlyGone = prev.filter(
    (item) => !item.exiting && !nextIds.has(item.id) && !stillExiting.some((e) => e.id === item.id),
  );

  const exitingTail = reduceMotion
    ? []
    : [...stillExiting, ...newlyGone.map((item) => ({ ...item, exiting: true as const }))];

  visible.value = [
    ...next.map((item) => ({
      ...item,
      exiting: false,
    })),
    ...exitingTail,
  ];
};

const onShow = (event: WindowEventMap[typeof TOAST_SHOW_EVENT]) => {
  queue.value?.push(event.detail ?? {});
};

const onDismissEvent = (event: WindowEventMap[typeof TOAST_DISMISS_EVENT]) => {
  const key = event.detail?.key;
  if (key) {
    queue.value?.dismiss(key);
  } else {
    queue.value?.clear();
  }
};

onMounted(() => {
  const flagWindow = window as ProviderFlagWindow;
  // Как у Button: process.env читает бандлер потребителя, у библиотеки import.meta.env нет.
  if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
    if (flagWindow[PROVIDER_FLAG]) {
      console.warn(
        '[ambt-ui-kit] ToastProvider already mounted. Duplicate providers will show each toast twice.',
      );
    }
    flagWindow[PROVIDER_FLAG] = true;
  }

  const nextQueue = new ToastQueue({
    onChange: syncFromQueue,
    duration: props.duration,
    maxVisible: props.maxVisible,
  });
  queue.value = nextQueue;

  window.addEventListener(TOAST_SHOW_EVENT, onShow);
  window.addEventListener(TOAST_DISMISS_EVENT, onDismissEvent);
});

onBeforeUnmount(() => {
  window.removeEventListener(TOAST_SHOW_EVENT, onShow);
  window.removeEventListener(TOAST_DISMISS_EVENT, onDismissEvent);
  queue.value?.destroy();
  queue.value = null;
  if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
    (window as ProviderFlagWindow)[PROVIDER_FLAG] = false;
  }
});

const onDismiss = (id: string) => {
  queue.value?.dismissById(id);
};

const onAction = (id: string) => {
  queue.value?.runAction(id);
};

const onExitComplete = (id: string) => {
  visible.value = visible.value.filter((item) => item.id !== id);
};

const onExpandChange = (id: string, expanded: boolean) => {
  queue.value?.setExpanded(id, expanded);
};

const onPause = (id: string) => {
  queue.value?.pause(id);
};

const onResume = (id: string) => {
  const item = visible.value.find((entry) => entry.id === id);
  if (!item || item.exiting || item.expanded) {
    return;
  }
  queue.value?.resume(id);
};
</script>

<template>
  <Teleport to="body">
    <ToastViewport
      :position="position"
      :region-label="labels.regionLabel"
      :items="visible"
      :labels="labels"
      :exiting-ids="exitingIds"
      :entering-ids="enteringIds"
      @dismiss="onDismiss"
      @action="onAction"
      @expand-change="onExpandChange"
      @pause="onPause"
      @resume="onResume"
      @exit-complete="onExitComplete"
    />
  </Teleport>
</template>
