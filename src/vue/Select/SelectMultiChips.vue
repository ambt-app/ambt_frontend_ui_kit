<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { planSelectChipsOverflow, type SelectOption } from '../../core';
import Chip from '../Chip/Chip.vue';

const CHIPS_GAP = 6;

const props = withDefaults(
  defineProps<{
    options: SelectOption[];
    disabled?: boolean;
    chipsClassName: string;
    chipsMeasureClassName: string;
    chipsOverflowClassName: string;
  }>(),
  {
    disabled: false,
  },
);

const emit = defineEmits<{
  remove: [value: string];
}>();

const containerRef = ref<HTMLElement | null>(null);
const measureRef = ref<HTMLElement | null>(null);
const visibleCount = ref(props.options.length);
let observer: ResizeObserver | null = null;

const visibleOptions = computed(() => props.options.slice(0, visibleCount.value));
const overflowCount = computed(() => Math.max(0, props.options.length - visibleCount.value));

const recompute = () => {
  const container = containerRef.value;
  const measureRow = measureRef.value;
  if (!container || !measureRow) {
    return;
  }
  const availableWidth = container.clientWidth;
  // 0 — layout ещё не измерен (jsdom / скрытый контейнер): не сворачиваем в +N.
  if (availableWidth <= 0) {
    visibleCount.value = measureRow.querySelectorAll('[data-select-chip-measure]').length;
    return;
  }
  const chipEls = measureRow.querySelectorAll<HTMLElement>('[data-select-chip-measure]');
  const overflowEl = measureRow.querySelector<HTMLElement>('[data-select-overflow-measure]');
  const chipWidths = Array.from(chipEls, (el) => el.offsetWidth);
  const overflowChipWidth = overflowEl?.offsetWidth ?? 0;
  const plan = planSelectChipsOverflow(chipWidths, availableWidth, CHIPS_GAP, overflowChipWidth);
  visibleCount.value = plan.visibleCount;
};

watch(
  () => props.options.map((option) => option.value).join('\0'),
  async () => {
    visibleCount.value = props.options.length;
    await nextTick();
    recompute();
  },
);

onMounted(async () => {
  await nextTick();
  recompute();
  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(recompute);
    observer.observe(containerRef.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<template>
  <div ref="containerRef" :class="chipsClassName">
    <!-- Клик по телу чипа всплывает к field и открывает Select; stop — только на dismiss. -->
    <Chip
      v-for="option in visibleOptions"
      :key="option.value"
      dismissible
      :disabled="disabled"
      :dismiss-label="`Remove ${option.label}`"
      @dismiss="emit('remove', option.value)"
    >
      {{ option.label }}
    </Chip>
    <Chip
      v-if="overflowCount > 0"
      :class="chipsOverflowClassName"
      :dismissible="false"
      :disabled="disabled"
      :aria-label="`${overflowCount} more selected`"
    >
      +{{ overflowCount }}
    </Chip>
  </div>

  <div ref="measureRef" :class="chipsMeasureClassName" aria-hidden="true">
    <span v-for="option in options" :key="option.value" data-select-chip-measure>
      <Chip dismissible :disabled="disabled">{{ option.label }}</Chip>
    </span>
    <span data-select-overflow-measure>
      <Chip :dismissible="false" :disabled="disabled">+{{ options.length }}</Chip>
    </span>
  </div>
</template>
