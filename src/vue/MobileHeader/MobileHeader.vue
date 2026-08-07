<script setup lang="ts">
import { CloseIcon, LogOutIcon, MarkIcon, MenuIcon } from '@ambt-app/icons/vue';
import {
  computed,
  getCurrentInstance,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useSlots,
  watch,
} from 'vue';
import { RouterLink } from 'vue-router';
import { mobileHeaderClassNames as cn, resolveMobileHeaderView } from '../../core';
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

/** Имя exit-keyframe — фильтруем bubbled animationend от детей. */
const OVERLAY_EXIT_ANIMATION = 'ambt-mh-fade-out';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isOverlayExitAnimation = (animationName: string): boolean =>
  animationName.split(',').some((name) => name.trim() === OVERLAY_EXIT_ANIMATION);

// Delayed unmount: overlay остаётся в DOM на время exit-fade.
const mounted = ref(props.open);
const exiting = ref(false);
const stuck = ref(false);
const stickySentinelRef = ref<HTMLDivElement | null>(null);

watch(
  () => props.open,
  (open) => {
    if (open) {
      mounted.value = true;
      exiting.value = false;
      return;
    }

    if (!mounted.value) {
      return;
    }

    // Без анимации — сразу снимаем overlay (animationend не придёт).
    if (prefersReducedMotion()) {
      mounted.value = false;
      exiting.value = false;
      return;
    }

    exiting.value = true;
  },
);

/** Слушатель `@logout` или слот иконки — показываем кнопку Log Out. */
const showLogout = computed(() => {
  const vnodeProps = instance?.vnode.props;
  return typeof vnodeProps?.onLogout === 'function' || Boolean(slots['logout-icon']);
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveMobileHeaderView({
    open: mounted.value,
    stuck: stuck.value,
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

const overlayClassName = computed(() =>
  [cn.overlay, exiting.value ? cn.overlayExit : cn.overlayEnter].filter(Boolean).join(' '),
);

const onToggle = () => {
  emit('update:open', !props.open);
};

const onLogoutClick = () => {
  emit('logout');
};

const onOverlayAnimationEnd = (event: AnimationEvent) => {
  if (!exiting.value) {
    return;
  }
  // Игнорируем bubbled animationend от дочерних enter-keyframes.
  if (event.target !== event.currentTarget) {
    return;
  }
  // На exit у overlay только fade-out; пустой animationName — jsdom/тесты.
  if (event.animationName && !isOverlayExitAnimation(event.animationName)) {
    return;
  }
  mounted.value = false;
  exiting.value = false;
};

// Блокируем скролл страницы, пока overlay смонтирован (включая exit).
let previousOverflow = '';
watch(
  mounted,
  (isMounted) => {
    if (typeof document === 'undefined') {
      return;
    }
    if (isMounted) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return;
    }
    document.body.style.overflow = previousOverflow;
  },
  { immediate: true },
);

// Тень (--stuck) только когда sticky-бар реально прилип.
let stickyObserver: IntersectionObserver | null = null;
onMounted(() => {
  const sentinel = stickySentinelRef.value;
  if (!sentinel || typeof IntersectionObserver !== 'function') {
    return;
  }
  stickyObserver = new IntersectionObserver(
    ([entry]) => {
      stuck.value = entry != null && !entry.isIntersecting;
    },
    { threshold: 0 },
  );
  stickyObserver.observe(sentinel);
});

onBeforeUnmount(() => {
  stickyObserver?.disconnect();
  stickyObserver = null;
  if (typeof document !== 'undefined' && mounted.value) {
    document.body.style.overflow = previousOverflow;
  }
});

const itemClass = (item: VueMobileHeaderNavItem) => view.value.itemClassName(item.active);
</script>

<template>
  <div :class="cn.shell">
    <div ref="stickySentinelRef" :class="cn.stickySentinel" aria-hidden="true" />
    <header v-bind="rootAttrs">
      <!-- In-flow: всегда menu-icon — иначе при transparent overlay-bg hamburger мгновенно станет X. -->
      <div :class="cn.bar" :aria-hidden="mounted || undefined">
        <div :class="cn.brand">
          <div v-if="view.showLogo" :class="cn.logo">
            <slot name="logo">
              <MarkIcon :width="48" :height="48" />
            </slot>
          </div>
          <p :class="cn.title">{{ title }}</p>
        </div>
        <button
          type="button"
          :class="cn.toggle"
          :aria-expanded="mounted ? undefined : view.toggleAriaExpanded"
          :aria-label="mounted ? undefined : view.toggleAriaLabel"
          :tabindex="mounted ? -1 : undefined"
          @click="onToggle"
        >
          <span :class="cn.toggleIcon">
            <slot name="menu-icon">
              <MenuIcon />
            </slot>
          </span>
        </button>
      </div>

      <div
        v-if="mounted"
        :class="overlayClassName"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        @animationend="onOverlayAnimationEnd"
      >
        <div :class="cn.bar">
          <div :class="cn.brand">
            <div v-if="view.showLogo" :class="cn.logo">
              <slot name="logo">
                <MarkIcon :width="48" :height="48" />
              </slot>
            </div>
            <p :class="cn.title">{{ title }}</p>
          </div>
          <!-- Close только здесь: fade-in контейнера по Figma Close Button. -->
          <button
            type="button"
            :class="cn.toggle"
            :aria-expanded="view.toggleAriaExpanded"
            :aria-label="view.toggleAriaLabel"
            @click="onToggle"
          >
            <span :class="cn.toggleIcon">
              <slot name="close-icon">
                <CloseIcon />
              </slot>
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
            <span :class="cn.logoutIcon">
              <slot name="logout-icon">
                <LogOutIcon />
              </slot>
            </span>
            {{ logoutLabel }}
          </button>
          <p v-if="view.showVersion" :class="cn.version">{{ version }}</p>
        </div>
      </div>
    </header>
  </div>
</template>
