<script setup lang="ts">
import { resolveSelectOptionLabelClassName, type SelectOption, type SelectView } from '../../core';
import Avatar from '../Avatar/Avatar.vue';

/**
 * Listbox селекта. Один и тот же — в панели телепорта у отдельного селекта и
 * на месте у встроенного. Состояние (активный пункт, выбор) держит `Select`,
 * здесь только разметка и события пунктов.
 */
defineProps<{
  listboxId: string;
  /**
   * `id` видимого заголовка списка — у листа это подпись поля (ADR-058). У
   * панели и встроенного списка заголовка нет: имя несёт combobox.
   */
  labelledby?: string;
  /** Префикс `id` пункта: к нему приписывается `option.value`. */
  optionIdPrefix: string;
  options: SelectOption[];
  view: SelectView;
  multiple: boolean;
  emptyText: string;
  optionClass: (option: SelectOption, index: number) => string;
  isSelected: (value: string) => boolean;
  optionMark: (value: string) => string;
}>();

const emit = defineEmits<{
  activate: [index: number];
  select: [value: string];
}>();
</script>

<template>
  <!-- mousedown.prevent: фокус остаётся на combobox. Щелчок по пункту (или по
       «пусто») иначе уводил его на div пункта или на body — и набор, стрелки,
       Enter и Esc переставали доходить до списка. Сам click отменой не гасится. -->
  <div
    :id="listboxId"
    :class="view.listClassName"
    role="listbox"
    :aria-labelledby="labelledby"
    :aria-multiselectable="multiple || undefined"
    @mousedown.prevent
  >
    <!-- role=status: анонс пустого результата для screen reader (listbox без option). -->
    <div v-if="options.length === 0" :class="view.emptyClassName" role="status">
      {{ emptyText }}
    </div>
    <template v-else>
      <div
        v-for="(option, index) in options"
        :id="`${optionIdPrefix}${option.value}`"
        :key="option.value"
        role="option"
        tabindex="-1"
        :aria-selected="isSelected(option.value)"
        :aria-disabled="option.disabled || undefined"
        :class="optionClass(option, index)"
        @mouseenter="emit('activate', index)"
        @click.stop="emit('select', option.value)"
        @keydown.enter.prevent="emit('select', option.value)"
        @keydown.space.prevent="emit('select', option.value)"
      >
        <!-- Инициалы дублируют подпись — скринридеру хватает её. Плашка 20
             (9px) — Avatar кита (прототип :1152, :492). -->
        <Avatar v-if="option.initials" :size="20" aria-hidden="true">
          {{ option.initials }}
        </Avatar>
        <span
          v-if="option.swatch"
          :class="view.swatchClassName"
          :style="{ background: option.swatch }"
          aria-hidden="true"
        />
        <span :class="view.optionTextClassName">
          <span :class="resolveSelectOptionLabelClassName(option)">{{ option.label }}</span>
          <span v-if="option.hint" :class="view.optionHintClassName">{{ option.hint }}</span>
        </span>
        <span v-if="option.meta" :class="view.optionMetaClassName">{{ option.meta }}</span>
        <!-- Индикатор один и справа: у множественного выбора полый кружок
             означает «не выбрано», заполненный — «выбрано». Состояние для
             скринридера несёт `aria-selected` на самой опции. -->
        <span v-if="optionMark(option.value)" :class="view.optionMarkClassName" aria-hidden="true">
          {{ optionMark(option.value) }}
        </span>
      </div>
    </template>
  </div>
</template>
