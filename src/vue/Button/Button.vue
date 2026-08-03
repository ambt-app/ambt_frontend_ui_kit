<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { assertButtonProps, buttonClassNames, resolveButtonView } from '../../core';
import type { ButtonProps } from './model/types';

// RouterLink custom не рендерит DOM-узел — fallthrough attrs иначе пропали бы.
// Явно раскладываем их на <a> / <button>.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ButtonProps>(), {
  // Без явного default Vue кастит Boolean-проп в `false` при отсутствии —
  // тогда aria-pressed="false" уезжает в DOM, как будто active передали.
  active: undefined,
});
const slots = useSlots();
const attrs = useAttrs();
const router = useRouter();

const view = computed(() => {
  const input = {
    variant: props.variant,
    iconPosition: props.iconPosition,
    iconOnly: props.iconOnly,
    hasIcon: Boolean(slots.icon),
    hasChildren: Boolean(slots.default),
    loading: props.loading ?? false,
    disabled: props.disabled ?? false,
    active: props.active,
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

const onLinkClick = (event: MouseEvent): void => {
  if (view.value.isDisabled) {
    event.preventDefault();
    return;
  }
  // custom-слот RouterLink не навигирует сам — пушим через роутер.
  if (props.to) {
    event.preventDefault();
    void router.push(props.to);
  }
};
</script>

<template>
  <RouterLink
    v-if="to"
    :to="to"
    custom
    v-slot="{ href }"
  >
    <a
      v-bind="{ ...attrs, ...viewAttrs }"
      :href="href"
      @click="onLinkClick"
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
