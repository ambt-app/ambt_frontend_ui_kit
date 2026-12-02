<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  ref,
  shallowRef,
  useId,
  useSlots,
  watch,
} from 'vue';
import {
  hasModalDialogOpen,
  isDrawerAnimated,
  resolveDrawerContainer,
  resolveDrawerView,
  returnDrawerFocus,
} from '../../core';
import type { DrawerProps } from './model/types';

/**
 * Шторка справа (ADR-030).
 *
 * НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
 * закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
 * модальным диалогом, селектор находил бы её — Esc не закрывал бы её никогда.
 */

/**
 * Страховка на случай, если `animationend` не придёт: кадры мог снять
 * `prefers-reduced-motion` или переопределить потребитель. Без неё шторка
 * осталась бы в DOM навсегда, перехватывая щелчки по странице.
 *
 * Заведомо длиннее самой долгой стилистики (Иней — 0.3s).
 */
const EXIT_FALLBACK_MS = 600;

// Атрибуты потребителя — на слой, а не на `Teleport`: у телепорта своего узла
// нет, и сквозные `class`/`data-*` пропали бы с предупреждением.
defineOptions({ inheritAttrs: false });

const props = defineProps<DrawerProps>();
const emit = defineEmits<{
  /** Просьба закрыть: Esc, щелчок по затемнению или кнопка «Закрыть». */
  close: [];
  /**
   * Выход доигран: панель и затемнение сняты с документа.
   *
   * Отдельно от `close`, потому что между ними проходит до 0.3s, и всё это
   * время страница ещё закрыта затемнением. Потребитель, который держит на
   * шторке `inert` фона или возврат фокуса, обязан снимать их здесь, а не по
   * своему же `open === false`: иначе в окне выхода Tab уходит на органы
   * управления под затемнением. У модалки этот сигнал даёт платформа —
   * нативное событие `close` у `<dialog>`; шторка сознательно не `dialog`
   * (ADR-030, решение 1), поэтому объявляет его сама.
   *
   * Событие про ВЫХОД, а не про размонтирование: снимут сам `<Drawer>` при
   * `open === true` — оно не придёт. Так и задумано, потому что снимать
   * шторку самому и значит отменять выход, ради которого `open` и сделан
   * пропом; а тот, кто её снял, и без события знает, что её больше нет.
   *
   * По той же причине его не будет, если `open` вернулся РАНЬШЕ, чем панель
   * успела уйти из документа: уходить было нечему, отменять вокруг неё нечего.
   * Успела уйти и вернулась — событие про тот, состоявшийся выход придёт.
   */
  exited: [];
}>();
const slots = useSlots();
// Идентификаторы для связи панели с заголовком и подзаголовком — так же, как в
// React-адаптере: `aria-labelledby` на видимый заголовок вместо копии текста в
// `aria-label`, иначе скринридер объявляет подпись дважды. Исключение — поле в
// слоте `heading`: тогда имя даёт строка `title` (см. `labelledByHeading`).
const titleId = useId();
const subtitleId = useId();

const mounted = ref(props.open);
const instance = getCurrentInstance();
/**
 * Куда переносить слой: `container`; иначе `<dialog>`, внутри которого шторка
 * стоит, открытая модалка или `body` (`resolveDrawerContainer`). Выбирается при
 * открытии: цель `Teleport` ищется, когда он монтируется, и узел, появившийся
 * после монтирования `Drawer`, иначе не нашёлся бы. Повторное открытие посреди
 * выхода — в тот же узел; после выхода цель сбрасывается.
 */
const target = shallowRef<string | HTMLElement | null>(null);

/**
 * Цель для открытия или `null`, пока компонента нет в документе. Якорь — свой
 * узел шторки на месте (`$el`: заглушка `v-if` или начало `Teleport`): по нему
 * видно, стоит ли она внутри `<dialog>`. Правило по строению, а не по `:modal`:
 * модалка, открытая тем же обновлением, зовёт `showModal()` позже (ревью #143).
 */
const resolveTarget = (): string | HTMLElement | null => {
  if (props.container) {
    return props.container;
  }
  const anchor = instance?.proxy?.$el as Node | null | undefined;
  return anchor ? resolveDrawerContainer(anchor) : null;
};
const closing = ref(false);
const panelRef = ref<HTMLElement | null>(null);
let exitTimer: ReturnType<typeof setTimeout> | null = null;
/** Нажатие пришло на затемнение, а не в панель — см. `onLayerMouseDown`. */
let pressedOnBackdrop = false;

/** Снять страховочный таймер выхода, если он висит. */
const clearExitTimer = (): void => {
  if (exitTimer !== null) {
    clearTimeout(exitTimer);
    exitTimer = null;
  }
};

/**
 * Какие слоты переданы. Отдельным состоянием, а не чтением `slots` внутри
 * `computed`: объект слотов нереактивен (в prod-сборке Vue это голый
 * `instance.slots`), и вид закешировал бы шапку и подвал первого рендера — слот,
 * появившийся позже (`<template v-if="dirty" #actions-start>`), остался бы без
 * подвала. `onBeforeUpdate` видит уже обновлённые слоты, и запись в нём не
 * заводит второго рендера: этот же рендер новое значение и заберёт.
 */
const readSlots = () => ({
  overline: Boolean(slots.overline),
  heading: Boolean(slots.heading),
  actions: Boolean(slots.actions),
  actionsStart: Boolean(slots['actions-start']),
});
const passedSlots = shallowRef(readSlots());
onBeforeUpdate(() => {
  passedSlots.value = readSlots();
});

const view = computed(() =>
  resolveDrawerView({
    closing: closing.value,
    hasOverline: passedSlots.value.overline,
    hasHeading: passedSlots.value.heading,
    hasActions: passedSlots.value.actions,
    hasActionsStart: passedSlots.value.actionsStart,
  }),
);

/**
 * Что было в фокусе до открытия: туда фокус вернётся после выхода
 * (`resolveDrawerFocusReturn`). Запоминается один раз на показ — повторное
 * открытие посреди выхода оставляет прежний узел, ведь фокус уже в панели.
 */
let opener: Element | null = null;
/**
 * Отмена отложенного возврата фокуса (`returnDrawerFocus`) — при новом
 * открытии. При снятии шторки не отменяем: потребитель вправе снять её по
 * `exited`, а возврат и так ограничен по времени и чужой фокус не трогает.
 */
let cancelFocusReturn: (() => void) | null = null;

/**
 * Конец выхода: панель и затемнение уходят из документа.
 *
 * `exited` шлём только если было что снимать — `finish()` зовут три источника
 * (кадров нет, `animationend`, страховочный таймер), и повторный вызов не
 * должен рождать второе событие.
 *
 * И шлём его ПОСЛЕ патча DOM. `mounted.value = false` лишь планирует перерисовку,
 * поэтому синхронный `emit` заставал бы слой ещё в документе — а обработчик
 * читает контракт «шторки больше нет». В React этот же вызов живёт в эффекте,
 * то есть уже после коммита; `nextTick` выравнивает адаптеры на одном моменте.
 */
const finish = (): void => {
  const wasMounted = mounted.value;
  closing.value = false;
  mounted.value = false;
  target.value = null;
  clearExitTimer();
  if (!wasMounted) {
    return;
  }
  void nextTick(() => {
    // Пока событие ждало патча, потребитель мог вернуть `open` — и тогда патча
    // не было вовсе: Vue схлопывает `false` → `true` в одну перерисовку, панель
    // из документа не уходила, а `exited` обещает обратное. Потребитель по нему
    // снимает `inert` с фона и возвращает фокус, то есть разбирает хром вокруг
    // шторки, которая осталась на экране.
    //
    // React такого не допускает по устройству: его вызов живёт в эффекте того
    // коммита, где узел действительно сняли. Эта проверка возвращает Vue к тому
    // же смыслу — «событие только если панель и правда ушла».
    if (mounted.value) {
      return;
    }
    emit('exited');
    // После `exited`: если потребитель сам перевёл фокус, он и останется; а
    // снятый там `inert` фона дойдёт до DOM проходом позже — возврат подождёт.
    cancelFocusReturn = returnDrawerFocus(opener);
    opener = null;
  });
};

/**
 * Фокус уходит на саму панель, а не на первый орган управления: элемент при
 * программном фокусе матчит `:focus-visible`, и кольцо загоралось бы при каждом
 * открытии мышью. Панель с `tabindex="-1"` объявляет себя по заголовку, дальше
 * Tab идёт внутрь по порядку.
 */
const focusPanel = async (): Promise<void> => {
  await nextTick();
  panelRef.value?.focus();
};

/**
 * Выход: ждём кадры, а если их нет — исчезаем сразу.
 *
 * Проверка идёт ПОСЛЕ `nextTick`, когда класс выхода уже на слое: до него
 * `getComputedStyle` вернул бы анимацию ВХОДА (`--mAnim`), которая непуста
 * всегда, и «кадров нет» не определилось бы никогда.
 *
 * Кадров может не быть по двум причинам: `prefers-reduced-motion` снимает их
 * медиазапросом, и потребитель вправе переопределить `--ovOut` в `none`. Обе
 * закрывает одна проверка.
 */
const startExit = async (): Promise<void> => {
  await nextTick();
  if (!closing.value) {
    return;
  }
  if (!isDrawerAnimated(panelRef.value)) {
    finish();
    return;
  }
  clearExitTimer();
  exitTimer = setTimeout(finish, EXIT_FALLBACK_MS);
};

watch(
  () => props.open,
  (open) => {
    if (open) {
      // Таймер прошлого выхода снимается ЗДЕСЬ, и это не уборка ради порядка.
      // Открыли шторку раньше, чем доиграл выход предыдущей (в профиле — закрыл
      // одну карточку и сразу открыл другую), — и висящий таймер вызвал бы
      // `finish()` у уже открытой панели. `props.open` при этом остался бы `true`,
      // watch больше не сработал бы, и вернуть шторку было бы нечем.
      //
      // React той же ошибки не допускает по устройству: у него страховка живёт в
      // эффекте по `closing`, и его cleanup снимает таймер сам.
      clearExitTimer();
      cancelFocusReturn?.();
      cancelFocusReturn = null;
      opener ??= document.activeElement;
      if (!mounted.value || target.value === null) {
        target.value = resolveTarget();
      }
      closing.value = false;
      mounted.value = true;
      void focusPanel();
      return;
    }
    if (!mounted.value) {
      return;
    }
    closing.value = true;
    void startExit();
  },
  { immediate: true },
);

/**
 * Панель играет две анимации за жизнь — появление и выход. Событие появления
 * приходит сюда же, поэтому решает флаг, а не сам факт события. Чужие кадры
 * изнутри панели отсекаем по цели: они всплывают тем же событием.
 */
const onPanelAnimationEnd = (event: AnimationEvent): void => {
  if (!closing.value || event.target !== panelRef.value) {
    return;
  }
  finish();
};

const onKeydown = (event: KeyboardEvent): void => {
  // Esc, который уже кто-то обработал, — не наш. Открытый `Select` внутри
  // шторки закрывает свой список на поле и зовёт `preventDefault` раньше, чем
  // событие доходит до документа: без этой проверки одно нажатие закрывало бы
  // и список, и шторку вместе с набранной правкой.
  if (event.key !== 'Escape' || event.defaultPrevented || !mounted.value || hasModalDialogOpen()) {
    return;
  }
  event.preventDefault();
  emit('close');
};

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', onKeydown);
}

/**
 * Нажатие пришло на затемнение, а не в панель.
 *
 * Одного `.self` на `click` недостаточно, и это не перестраховка: `click`
 * приходит на ОБЩЕГО предка целей нажатия и отпускания. Выделил текст в панели,
 * отпустил над затемнением — общим предком оказывается слой, `.self` совпадает,
 * и шторка закрылась бы вместе с набранной правкой. Тот же флаг и по той же
 * причине держит `Modal`.
 */
const onLayerMouseDown = (event: MouseEvent): void => {
  pressedOnBackdrop = event.target === event.currentTarget;
};

const onLayerClick = (event: MouseEvent): void => {
  const startedOnBackdrop = pressedOnBackdrop;
  pressedOnBackdrop = false;
  if (startedOnBackdrop && event.target === event.currentTarget) {
    emit('close');
  }
};

// Открыта с самого монтирования: якоря до него нет. До этой минуты `Teleport`
// выключен и рисует слой на месте — синхронно, как до портала; здесь он
// переезжает в цель до отрисовки кадра. Перенос узла снимает с него фокус —
// вернуть его, когда слой встанет.
onMounted(() => {
  if (mounted.value && target.value === null) {
    target.value = resolveTarget();
    void focusPanel();
  }
});

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', onKeydown);
  }
  clearExitTimer();
});
</script>

<template>
  <!--
    Щелчок по затемнению закрывает так же, как «Закрыть». Решают ДВА события:
    `click` один сказал бы «да» и на щелчке, начатом внутри панели (см.
    `onLayerMouseDown`).
  -->
  <!-- Слой — в `body` (или `container`): `fixed` внутри предка со стеклом
       (`backdrop-filter`) или `transform` отсчитывался бы от предка, а не от окна
       (AMBT-326, AMBT-327). -->
  <Teleport v-if="mounted" :to="target ?? 'body'" :disabled="target === null">
    <!-- biome-ignore lint/a11y/noStaticElementInteractions: затемнение закрывает шторку щелчком, клавиатурный путь — Escape и «Закрыть» -->
    <!-- biome-ignore lint/a11y/useKeyWithClickEvents: у затемнения нет своей клавиатурной роли -->
    <div
      v-bind="$attrs"
      :class="view.className"
      @mousedown="onLayerMouseDown"
      @click="onLayerClick"
    >
      <!-- Имя панели — видимый заголовок; с полем в слоте `heading` — строка
         `title`: иначе шторка переименовывалась бы на каждый набранный символ. -->
      <!-- Диалог ролью, а не элементом (ADR-030, решение 1), с именем (WK-03.4).
         Без `aria-modal` и без круга Tab: шторка фокус не запирает (ADR-013,
         решение 2; ADR-027) — рейл хоста рядом с затемнением остаётся доступен. -->
      <section
        ref="panelRef"
        :class="view.panelClassName"
        role="dialog"
        tabindex="-1"
        :aria-labelledby="view.labelledByHeading ? titleId : undefined"
        :aria-label="view.labelledByHeading ? undefined : title"
        :aria-describedby="subtitle ? subtitleId : undefined"
        @animationend="onPanelAnimationEnd"
      >
        <div :class="view.headerClassName">
          <!-- С overline «Закрыть ✕» встаёт в его ряд, а заголовок — под ряд на всю
             ширину (прототип :1084–1099); без него — справа от колонки имени,
             как у шторки «Организация» (:823). Кнопка одна, меняется место. -->
          <div v-if="view.showOverline" :class="view.overlineClassName">
            <slot name="overline" />
            <button
              type="button"
              :class="view.closeClassName"
              :aria-label="closeAriaLabel"
              @click="emit('close')"
            >
              {{ closeLabel }} <span aria-hidden="true">✕</span>
            </button>
          </div>
          <div :class="view.infoClassName">
            <!-- С полем в слоте `heading` заголовок — `div` с ролью heading того же
               уровня, а не `h2`: у `h2` модель содержимого только фразовая, а поле
               правки несёт блочные узлы (корень InlineEdit, подсказка). -->
            <!-- biome-ignore lint/a11y/useSemanticElements: `h2` не может содержать блочное поле правки, роль и уровень те же -->
            <div
              v-if="!view.labelledByHeading"
              :id="titleId"
              :class="view.titleClassName"
              role="heading"
              aria-level="2"
            >
              <slot name="heading" />
            </div>
            <h2 v-else :id="titleId" :class="view.titleClassName">{{ title }}</h2>
            <p v-if="subtitle" :id="subtitleId" :class="view.subtitleClassName">{{ subtitle }}</p>
          </div>
          <button
            v-if="!view.showOverline"
            type="button"
            :class="view.closeClassName"
            :aria-label="closeAriaLabel"
            @click="emit('close')"
          >
            {{ closeLabel }} <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div :class="view.bodyClassName">
          <slot />
        </div>

        <!-- Подвал — после тела и вне его прокрутки: прибит к низу панели.
           [левая группа][распорка][кнопки] — ряд прототипа (:1133–1138). -->
        <div v-if="view.showActions" :class="view.actionsClassName">
          <template v-if="view.showActionsStart">
            <div :class="view.actionsStartClassName">
              <slot name="actions-start" />
            </div>
            <span :class="view.actionsSpacerClassName" />
          </template>
          <slot name="actions" />
        </div>
      </section>
    </div>
  </Teleport>
</template>
