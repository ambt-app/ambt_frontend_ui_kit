<script setup lang="ts">
import { CheckIcon } from '@ambt-app/icons/vue';
import {
  computed,
  normalizeClass,
  onBeforeUpdate,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
} from 'vue';
import { resolvePopupItemView } from '../../core';
import type { PopupItemProps } from './model/types';

// Пункт — button, а не div: клавиатура и disabled достаются бесплатно.

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopupItemProps>(), {
  tone: 'normal',
  // Явное `undefined`: булев проп без умолчания Vue приводит к `false`, и
  // колонка точки встала бы у каждого пункта, а не только в списке выбора.
  selected: undefined,
  // `undefined` по тому же доводу: иначе каждый пункт стал бы `menuitemradio`.
  checked: undefined,
  counter: undefined,
  keyLabel: undefined,
  hint: undefined,
});
const attrs = useAttrs();
const slots = useSlots();
const hintId = useId();

/**
 * Передан ли слот `#hint`. Отдельным состоянием, а не чтением `slots` внутри
 * `computed`: объект слотов нереактивен, и вид закешировал бы слот первого
 * рендера — подсказка, появившаяся позже (`<template v-if="…" #hint>`), не
 * нарисовалась бы. `onBeforeUpdate` видит уже обновлённые слоты, и запись в нём
 * не заводит второго рендера. Тот же приём у `Modal` и `Drawer`.
 */
const hintSlot = shallowRef(Boolean(slots.hint));
onBeforeUpdate(() => {
  hintSlot.value = Boolean(slots.hint);
});

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolvePopupItemView({
    tone: props.tone,
    disabled: props.disabled,
    focusableWhenDisabled: props.focusableWhenDisabled,
    hasIcon: Boolean(slots.icon),
    hasDot: props.dot,
    selected: props.selected,
    checked: props.checked,
    checkRole: props.checkRole,
    // Счётчик «0» — валидное значение, поэтому проверка на null, а не на falsy.
    hasCounter: props.counter != null,
    hasKey: Boolean(props.keyLabel),
    hasTrailing: Boolean(slots.trailing),
    // Слот перекрывает проп, поэтому одного `hint` для решения мало.
    hasHint: hintSlot.value || (props.hint !== undefined && props.hint !== ''),
    className: consumerClass || undefined,
  });
});

/**
 * Щелчок по пункту, выключенному без потери фокуса. Enter и пробел на кнопке
 * рождают тот же `click`, так что гасится и выбор с клавиатуры. `preventDefault`
 * — договорённость кита «обработано» (1674fde): меню по нему не закрывается, а
 * кнопка формы не отправляет форму.
 */
const preventActivation = (event: MouseEvent): void => {
  event.preventDefault();
};

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  // Описание потребителя не вытесняется подсказкой, а дополняется ей — как в
  // `Input`. Склеивается здесь, а не в шаблоне: явный `:aria-describedby` после
  // `v-bind` молча затёр бы пришедший атрибут.
  const describedBy =
    [
      typeof rest['aria-describedby'] === 'string' ? rest['aria-describedby'] : undefined,
      view.value.showHint ? hintId : undefined,
    ]
      .filter(Boolean)
      .join(' ') || undefined;
  const base = {
    ...rest,
    class: view.value.className,
    role: view.value.role,
    'aria-checked': view.value.ariaChecked,
    'aria-describedby': describedBy,
  };
  if (view.value.ariaDisabled === undefined) {
    return base;
  }
  // Обработчик потребителя (`@click` проваливается сюда атрибутом `onClick`) у
  // пункта, выключенного без потери фокуса, не зовётся: нативный `disabled` не
  // пропустил бы щелчок вовсе.
  return {
    ...base,
    'aria-disabled': view.value.ariaDisabled,
    onClick: preventActivation,
  };
});
</script>

<template>
  <button v-bind="rootAttrs" :type="type ?? 'button'" :disabled="view.disabled">
    <!-- Слот точки выбранного — первым, левее иконки, как у K-07 и K-17. Точка
         только рисует: выбранное роль `menuitem` не несёт (этап А). -->
    <span v-if="view.showSelection" :class="view.selectionClassName" aria-hidden="true">
      <span v-if="view.showSelectionDot" :class="view.selectionDotClassName" />
    </span>
    <!-- Колонка отметки ✓ — пункт выбора меню (K-53): первой, как точка выбранного. -->
    <span v-if="view.showCheck" :class="view.checkClassName" aria-hidden="true">
      <CheckIcon v-if="view.showCheckIcon" :class="view.checkIconClassName" />
    </span>
    <span v-if="view.showIcon" :class="view.iconClassName">
      <slot name="icon" />
    </span>
    <span v-if="view.showDot" :class="view.dotClassName" />
    <span v-if="view.showHint" :class="view.textClassName">
      <span :class="view.labelClassName">
        <slot />
      </span>
      <!-- Подсказка — описание пункта, а не часть имени: имя кнопки собирается из
           её текста, и без `aria-hidden` скринридер прочёл бы подсказку дважды —
           в имени и в описании. `aria-describedby` текст скрытого узла берёт:
           узел указан прямо. Погашенный пункт в фокусе меню остаётся, и причина
           читается и у него. -->
      <span :id="hintId" :class="view.hintClassName" aria-hidden="true">
        <slot name="hint">{{ hint }}</slot>
      </span>
    </span>
    <span v-else :class="view.labelClassName">
      <slot />
    </span>
    <span v-if="view.showCounter" :class="view.counterClassName">{{ counter }}</span>
    <span v-if="view.showKey" :class="view.keyClassName">{{ keyLabel }}</span>
    <span v-if="view.showTrailing" :class="view.trailingClassName">
      <slot name="trailing" />
    </span>
  </button>
</template>
