<script setup lang="ts">
import { UserIcon } from '@ambt-app/icons/vue';
import { computed, normalizeClass, ref, useAttrs, useSlots } from 'vue';
import { avatarClassNames, resolveAvatarView } from '../../core';
import type { AvatarProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слоте — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AvatarProps>(), {
  size: 24,
  tone: 'primary',
  alt: '',
});
const attrs = useAttrs();
const slots = useSlots();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveAvatarView({
    size: props.size,
    tone: props.tone,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className };
});

// Битая ссылка на фото — откат на инициалы, как в React: запомнен только
// адрес, который не загрузился, новый пробуется заново.
const failedSrc = ref<string | null>(null);
const showImage = computed(() => Boolean(props.src) && failedSrc.value !== props.src);
// Заглушка бывшего участника (K-46) — когда инициалов не передали.
const showFormer = computed(() => props.tone === 'former' && !slots.default);
const onImageError = (): void => {
  failedSrc.value = props.src ?? null;
};
</script>

<template>
  <span v-bind="rootAttrs">
    <UserIcon v-if="showFormer" aria-hidden="true" />
    <img
      v-else-if="showImage"
      :class="avatarClassNames.image"
      :src="src"
      :alt="alt"
      @error="onImageError"
    />
    <slot v-else />
  </span>
</template>
