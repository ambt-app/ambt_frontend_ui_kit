<script setup lang="ts">
import { CloseIcon } from '@ambt-app/icons/vue';
import { computed, getCurrentInstance, normalizeClass, useAttrs } from 'vue';
import { resolveChipView } from '../../core/Chip';
import type { ChipProps } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ChipProps>(), {
  size: 'sm',
  dot: false,
  disabled: false,
  gone: false,
  dismissDisabled: false,
  dismissLabel: 'Remove',
  // Иначе Vue Boolean-проп без значения станет `false`, и «авто»-dismiss сломается.
  dismissible: undefined,
});

const emit = defineEmits<{
  dismiss: [];
}>();

const attrs = useAttrs();
const instance = getCurrentInstance();

const showDismiss = computed(() => {
  if (props.dismissible !== undefined) {
    return props.dismissible;
  }
  const vnodeProps = instance?.vnode.props;
  if (!vnodeProps) {
    return false;
  }
  // Слушатель `@dismiss` / `onDismiss` у родителя.
  return 'onDismiss' in vnodeProps;
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveChipView({
    size: props.size,
    dismissible: showDismiss.value,
    dot: props.dot,
    disabled: props.disabled,
    gone: props.gone,
    dismissDisabled: props.dismissDisabled,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.rootClassName,
  };
});

const onDismissClick = () => {
  if (!view.value.isDismissDisabled) {
    emit('dismiss');
  }
};
</script>

<template>
  <span v-bind="rootAttrs">
    <span v-if="$slots.avatar" :class="view.avatarClassName" aria-hidden="true">
      <slot name="avatar" />
    </span>
    <span v-if="view.showDot" :class="view.dotClassName" aria-hidden="true" />
    <span :class="view.labelClassName">
      <slot />
    </span>
    <button
      v-if="view.showDismiss"
      type="button"
      :class="view.dismissClassName"
      :disabled="view.isDismissDisabled"
      :aria-label="dismissLabel"
      @click.stop="onDismissClick"
    >
      <CloseIcon :width="12" :height="12" />
    </button>
  </span>
</template>
