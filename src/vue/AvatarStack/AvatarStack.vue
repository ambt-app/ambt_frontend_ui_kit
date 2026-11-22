<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import {
  resolveAvatarStackLabel,
  resolveAvatarStackLayout,
  resolveAvatarStackView,
} from '../../core';
import Avatar from '../Avatar/Avatar.vue';
import type { AvatarStackProps } from './model/types';

// Корень — кнопка или span: атрибуты раскладываем явно, как у Avatar.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AvatarStackProps>(), {
  size: 26,
  ring: 'panel',
});
const attrs = useAttrs();

// Стопка — кнопка, когда потребитель слушает щелчок: тот же признак, что
// `onClick` в React. Слушатель приходит в attrs, потому что в emits его нет.
const interactive = computed(
  () => typeof attrs.onClick === 'function' || Array.isArray(attrs.onClick),
);

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveAvatarStackView({
    size: props.size,
    ring: props.ring,
    interactive: interactive.value,
    className: consumerClass || undefined,
  });
});

const layout = computed(() =>
  resolveAvatarStackLayout({ count: props.people.length, max: props.max }),
);
const shown = computed(() => props.people.slice(0, layout.value.visible));

const name = computed(() => {
  const explicit = attrs['aria-label'];
  if (typeof explicit === 'string') {
    return explicit;
  }
  return resolveAvatarStackLabel({
    names: props.people.map((person) => person.name),
    label: props.label,
    max: props.max,
    emptyText: props.emptyText,
    formatOverflow: props.formatOverflow,
  });
});

const isEmpty = computed(() => props.people.length === 0);

const rootAttrs = computed(() => {
  const { class: _class, 'aria-label': _label, ...rest } = attrs;
  const base = { ...rest, class: view.value.className };
  if (interactive.value) {
    return { ...base, type: 'button', 'aria-label': name.value || undefined };
  }
  // Пустая стопка без кнопки — просто текст: его и прочтёт скринридер.
  if (isEmpty.value) {
    return base;
  }
  return { ...base, role: 'img', 'aria-label': name.value || undefined };
});
</script>

<template>
  <component
    :is="interactive ? 'button' : 'span'"
    v-if="!isEmpty || emptyText || interactive"
    v-bind="rootAttrs"
  >
    <span v-if="isEmpty && emptyText" :class="view.emptyClassName">{{ emptyText }}</span>
    <template v-else>
      <template v-for="(person, index) in shown" :key="person.id ?? index">
        <!-- Бывший участник — без слота: заглушку с иконкой Avatar рисует, только когда инициалов нет (K-46). -->
        <Avatar
          v-if="person.former"
          :class="view.itemClassName"
          :size="size"
          tone="former"
          aria-hidden="true"
        />
        <Avatar
          v-else
          :class="view.itemClassName"
          :size="size"
          :src="person.src"
          aria-hidden="true"
        >
          {{ person.initials }}
        </Avatar>
      </template>
      <span v-if="layout.overflow > 0" :class="view.moreClassName" aria-hidden="true">
        +{{ layout.overflow }}
      </span>
    </template>
  </component>
</template>
