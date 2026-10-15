<script setup lang="ts">
import { CheckIcon, CloseIcon, InfoIcon, WarningIcon } from '@ambt-app/icons/vue';
import { computed, nextTick, normalizeClass, onBeforeUnmount, ref, useAttrs, watch } from 'vue';
import { toastClassNames as cn, resolveToastView } from '../../core';
import type { ToastProps } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ToastProps>(), {
  type: 'info',
  showExpandToggle: undefined,
  expanded: false,
  exiting: false,
  entering: false,
});

const emit = defineEmits<{
  close: [];
  'expand-change': [expanded: boolean];
  /** Нажатие действия (`actionLabel`); закрывает тост вызывающий — как `ToastViewport`. */
  action: [];
  pause: [];
  resume: [];
  'exit-complete': [];
}>();

const attrs = useAttrs();
const descriptionRef = ref<HTMLParagraphElement | null>(null);
const truncated = ref(false);
let resizeObserver: ResizeObserver | null = null;

const measureTruncation = () => {
  const node = descriptionRef.value;
  if (!node || !props.description || props.expanded) {
    truncated.value = false;
    return;
  }
  truncated.value = node.scrollHeight > node.clientHeight + 1;
};

watch(
  () => [props.description, props.expanded] as const,
  async () => {
    await nextTick();
    measureTruncation();
  },
  { immediate: true },
);

watch(
  descriptionRef,
  (node) => {
    resizeObserver?.disconnect();
    resizeObserver = null;
    if (!node || typeof ResizeObserver === 'undefined') {
      return;
    }
    resizeObserver = new ResizeObserver(() => measureTruncation());
    resizeObserver.observe(node);
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

const showExpandToggle = computed(
  () =>
    props.showExpandToggle ?? (Boolean(props.description) && (props.expanded || truncated.value)),
);

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveToastView({
    type: props.type,
    hasDescription: Boolean(props.description),
    showExpandToggle: showExpandToggle.value,
    expanded: props.expanded,
    exiting: props.exiting,
    entering: props.entering,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    role: view.value.role,
    'aria-atomic': true as const,
  };
});

const descriptionClassName = computed(() =>
  [cn.description, props.expanded ? null : cn.descriptionClamped].filter(Boolean).join(' '),
);

const expandLabelText = computed(() =>
  view.value.expandLabelKey === 'collapse' ? props.collapseLabel : props.expandLabel,
);

const onClose = () => emit('close');
const onToggleExpand = () => emit('expand-change', !props.expanded);
const onPause = () => emit('pause');
const onResume = () => emit('resume');

/** Имя exit-keyframe — фильтруем bubbled animationend от детей. */
const TOAST_EXIT_ANIMATION = 'ambt-toast-exit';

const isToastExitAnimation = (animationName: string): boolean =>
  animationName.split(',').some((name) => name.trim() === TOAST_EXIT_ANIMATION);

const onAnimationEnd = (event: AnimationEvent) => {
  if (!props.exiting) {
    return;
  }
  if (event.target !== event.currentTarget) {
    return;
  }
  // Пустой animationName — jsdom/тесты.
  if (event.animationName && !isToastExitAnimation(event.animationName)) {
    return;
  }
  emit('exit-complete');
};
</script>

<template>
  <li
    v-bind="rootAttrs"
    @mouseenter="onPause"
    @mouseleave="onResume"
    @focusin="onPause"
    @focusout="onResume"
    @animationend="onAnimationEnd"
  >
    <div :class="view.accentClassName" aria-hidden="true" />
    <div :class="cn.content">
      <div :class="cn.header">
        <span :class="view.iconClassName">
          <CheckIcon v-if="type === 'success'" :width="18" :height="18" aria-hidden="true" />
          <CloseIcon v-else-if="type === 'error'" :width="18" :height="18" aria-hidden="true" />
          <WarningIcon v-else-if="type === 'warning'" :width="18" :height="18" aria-hidden="true" />
          <InfoIcon v-else :width="18" :height="18" aria-hidden="true" />
        </span>
        <p :class="cn.title">{{ title }}</p>
        <button type="button" :class="cn.close" :aria-label="closeLabel" @click="onClose">
          <CloseIcon :width="16" :height="16" aria-hidden="true" />
        </button>
      </div>
      <!-- Действие — ссылкой под описанием, на месте «Ещё» (WK-24.5); тост без
           описания держит под заголовком одну ссылку. -->
      <div v-if="view.showDescription || actionLabel" :class="cn.descriptionWrap">
        <p v-if="view.showDescription" ref="descriptionRef" :class="descriptionClassName">
          {{ description }}
        </p>
        <button
          v-if="view.showExpandToggle"
          type="button"
          :class="view.expandClassName"
          @click="onToggleExpand"
        >
          {{ expandLabelText }}
        </button>
        <button v-if="actionLabel" type="button" :class="cn.action" @click="emit('action')">
          {{ actionLabel }}
        </button>
      </div>
    </div>
  </li>
</template>
