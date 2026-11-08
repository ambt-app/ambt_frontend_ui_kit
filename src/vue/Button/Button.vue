<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { RouterLink } from 'vue-router';
import { assertButtonProps, buttonClassNames, resolveButtonView } from '../../core';
import type { ButtonProps } from './model/types';

// RouterLink custom не рендерит DOM-узел — fallthrough attrs иначе пропали бы.
// Явно раскладываем их на <a> / <button>.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ButtonProps>(), {
  size: 'normal',
  // Без явного default Vue кастит Boolean-проп в `false` при отсутствии —
  // тогда aria-pressed="false" уезжает в DOM, как будто active передали.
  active: undefined,
});
const slots = useSlots();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  const input = {
    variant: props.variant,
    tone: props.tone,
    dashed: props.dashed,
    size: props.size,
    iconPosition: props.iconPosition,
    iconOnly: props.iconOnly,
    iconSize: props.iconSize,
    hasIcon: Boolean(slots.icon),
    hasChildren: Boolean(slots.default),
    loading: props.loading ?? false,
    disabled: props.disabled ?? false,
    active: props.active,
    // Как в React: class потребителя мержится в resolveButtonView, иначе
    // viewAttrs.class перетирает attrs.class при v-bind spread.
    className: consumerClass || undefined,
  };

  assertButtonProps(input);
  return resolveButtonView(input);
});

/** Только заданные ARIA/data — иначе Vue сериализует `undefined` как строку у части атрибутов. */
const viewAttrs = computed(() => {
  const v = view.value;
  return {
    class: v.className,
    ...(v.dataActive !== undefined ? { 'data-active': v.dataActive } : {}),
    ...(v.ariaBusy !== undefined ? { 'aria-busy': v.ariaBusy } : {}),
    ...(v.ariaPressed !== undefined ? { 'aria-pressed': v.ariaPressed } : {}),
    ...(v.ariaCurrent !== undefined ? { 'aria-current': v.ariaCurrent } : {}),
    ...(v.ariaDisabled !== undefined ? { 'aria-disabled': v.ariaDisabled } : {}),
    ...(v.linkTabIndex !== undefined ? { tabindex: v.linkTabIndex } : {}),
  };
});

const onLinkClick = (event: MouseEvent, navigate: (e?: MouseEvent) => void): void => {
  if (view.value.isDisabled) {
    event.preventDefault();
    return;
  }
  // RouterLink custom: navigate(event) сохраняет guardEvent (Ctrl/Cmd/Shift/Alt,
  // middle-click, target=_blank) — как у нативного Link / vue-router.
  navigate(event);
};
</script>

<template>
  <RouterLink v-if="to" :to="to" custom v-slot="{ href, navigate }">
    <a v-bind="{ ...attrs, ...viewAttrs }" :href="href" @click="onLinkClick($event, navigate)">
      <span v-if="view.showSpinner" :class="buttonClassNames.spinner" aria-hidden="true" />
      <span v-if="view.iconBefore" :class="buttonClassNames.icon">
        <slot name="icon" />
      </span>
      <span v-if="view.showLabel" :class="buttonClassNames.label">
        <slot />
      </span>
      <span v-if="view.iconAfter" :class="buttonClassNames.icon">
        <slot name="icon" />
      </span>
    </a>
  </RouterLink>

  <button
    v-else
    v-bind="{ ...attrs, ...viewAttrs }"
    :type="type ?? 'button'"
    :disabled="view.isDisabled"
  >
    <span v-if="view.showSpinner" :class="buttonClassNames.spinner" aria-hidden="true" />
    <span v-if="view.iconBefore" :class="buttonClassNames.icon">
      <slot name="icon" />
    </span>
    <span v-if="view.showLabel" :class="buttonClassNames.label">
      <slot />
    </span>
    <span v-if="view.iconAfter" :class="buttonClassNames.icon">
      <slot name="icon" />
    </span>
  </button>
</template>
