<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveCardActionsView } from '../../core';

// Действия карточки в любом месте содержимого — там, где шапка не подходит:
// у карточки задачи «⋯» стоит в строке ключа, у карточки доски — рядом с
// датой. Ось `actionsOnHover` у `Card` прячет их так же, как слот шапки.
//
// `span`, а не `div`: обёртка встаёт внутрь строки, а строка бывает и `span`
// (прототип :165, :485), куда блочный элемент класть нельзя.

// Fallthrough attrs иначе не гарантировали бы класс потребителя последним.
defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  const consumerClass = normalizeClass(_class as string | Record<string, unknown> | unknown[]);
  return {
    ...rest,
    class: resolveCardActionsView({ className: consumerClass || undefined }).className,
  };
});
</script>

<template>
  <span v-bind="rootAttrs">
    <slot />
  </span>
</template>
