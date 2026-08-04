<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  normalizeClass,
  onBeforeUnmount,
  useAttrs,
  useSlots,
  watch,
} from 'vue';
import { RouterLink } from 'vue-router';
import { mobileHeaderClassNames as cn, logoMarkDataUri, resolveMobileHeaderView } from '../../core';
import type { MobileHeaderProps, VueMobileHeaderNavItem } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MobileHeaderProps>(), {
  title: 'Ambit',
  items: () => [],
  logoutLabel: 'Log Out',
});

const emit = defineEmits<{
  'update:open': [open: boolean];
  logout: [];
}>();

const slots = useSlots();
const attrs = useAttrs();
const instance = getCurrentInstance();

/** Слушатель `@logout` или слот иконки — показываем кнопку Log Out. */
const showLogout = computed(() => {
  const vnodeProps = instance?.vnode.props;
  return typeof vnodeProps?.onLogout === 'function' || Boolean(slots['logout-icon']);
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveMobileHeaderView({
    open: props.open,
    hasLogo: true,
    hasItems: props.items.length > 0,
    hasLogout: showLogout.value,
    hasVersion: Boolean(props.version),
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

const onToggle = () => {
  emit('update:open', !props.open);
};

const onLogoutClick = () => {
  emit('logout');
};

// Блокируем скролл страницы, пока fullscreen-меню открыто.
let previousOverflow = '';
watch(
  () => props.open,
  (open) => {
    if (typeof document === 'undefined') {
      return;
    }
    if (open) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return;
    }
    document.body.style.overflow = previousOverflow;
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof document !== 'undefined' && props.open) {
    document.body.style.overflow = previousOverflow;
  }
});

const itemClass = (item: VueMobileHeaderNavItem) => view.value.itemClassName(item.active);
</script>

<template>
  <header v-bind="rootAttrs">
    <!-- In-flow бар: при open скрыт от a11y (дубль в overlay). -->
    <div :class="cn.bar" :aria-hidden="view.showOverlay || undefined">
      <div :class="cn.brand">
        <div v-if="view.showLogo" :class="cn.logo">
          <slot name="logo">
            <img :src="logoMarkDataUri" alt="" width="48" height="48" />
          </slot>
        </div>
        <p :class="cn.title">{{ title }}</p>
      </div>
      <button
        type="button"
        :class="cn.toggle"
        :aria-expanded="view.showOverlay ? undefined : view.toggleAriaExpanded"
        :aria-label="view.showOverlay ? undefined : view.toggleAriaLabel"
        :tabindex="view.showOverlay ? -1 : undefined"
        @click="onToggle"
      >
        <span v-if="open ? $slots['close-icon'] : $slots['menu-icon']" :class="cn.toggleIcon">
          <slot v-if="open" name="close-icon" />
          <slot v-else name="menu-icon" />
        </span>
      </button>
    </div>

    <div
      v-if="view.showOverlay"
      :class="cn.overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
    >
      <div :class="cn.bar">
        <div :class="cn.brand">
          <div v-if="view.showLogo" :class="cn.logo">
            <slot name="logo">
              <img :src="logoMarkDataUri" alt="" width="48" height="48" />
            </slot>
          </div>
          <p :class="cn.title">{{ title }}</p>
        </div>
        <button
          type="button"
          :class="cn.toggle"
          :aria-expanded="view.toggleAriaExpanded"
          :aria-label="view.toggleAriaLabel"
          @click="onToggle"
        >
          <span v-if="$slots['close-icon']" :class="cn.toggleIcon">
            <slot name="close-icon" />
          </span>
        </button>
      </div>

      <div v-if="view.showNav" :class="cn.navShell">
        <nav :class="cn.nav" aria-label="Primary">
          <template v-for="item in items" :key="item.id">
            <RouterLink
              v-if="item.to"
              :to="item.to"
              :class="itemClass(item)"
              :aria-current="item.active ? 'page' : undefined"
            >
              <span :class="cn.itemLabel">{{ item.label }}</span>
              <span v-if="item.active" :class="cn.itemDot" aria-hidden="true" />
            </RouterLink>
            <a
              v-else-if="item.href"
              :href="item.href"
              :class="itemClass(item)"
              :aria-current="item.active ? 'page' : undefined"
            >
              <span :class="cn.itemLabel">{{ item.label }}</span>
              <span v-if="item.active" :class="cn.itemDot" aria-hidden="true" />
            </a>
            <div v-else :class="itemClass(item)" :aria-current="item.active ? 'page' : undefined">
              <span :class="cn.itemLabel">{{ item.label }}</span>
              <span v-if="item.active" :class="cn.itemDot" aria-hidden="true" />
            </div>
          </template>
        </nav>
      </div>

      <div v-if="showLogout || view.showVersion" :class="cn.footer">
        <button v-if="showLogout" type="button" :class="cn.logout" @click="onLogoutClick">
          <span v-if="$slots['logout-icon']" :class="cn.logoutIcon">
            <slot name="logout-icon" />
          </span>
          {{ logoutLabel }}
        </button>
        <p v-if="view.showVersion" :class="cn.version">{{ version }}</p>
      </div>
    </div>
  </header>
</template>
