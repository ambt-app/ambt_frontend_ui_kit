/**
 * Оси оформления и форма токенов (ADR-026).
 *
 * Три независимые оси задаются тремя атрибутами корня, а не одним именем темы:
 * `<html data-style="tool" data-scheme="1" data-mode="dark">`.
 */

/** Стилистика: Верстак · Бетон · Иней · Линза. */
export type AppearanceStyle = 'tool' | 'brut' | 'frost' | 'glass';

/**
 * Цветовая схема — индекс внутри стилистики, а не глобальная сущность:
 * схема `0` это собственная палитра стилистики (ADR-026, решение 2).
 */
export type AppearanceScheme = 0 | 1 | 2;

/** Режим, который уезжает в атрибут `data-mode`. */
export type AppearanceMode = 'light' | 'dark';

/**
 * Предпочтение режима. `system` хранится как `system` и разрешается в конкретный
 * режим только в момент записи атрибута (ADR-026, решение 5).
 */
export type AppearanceModePreference = AppearanceMode | 'system';

/** Полный набор осей — то, что хранится и едет в событии. */
export interface AppearancePreference {
  style: AppearanceStyle;
  scheme: AppearanceScheme;
  mode: AppearanceModePreference;
}

/**
 * Пятнадцать цветовых токенов. Имена совпадают с CSS-переменными без префикса
 * `--`: генератор просто дописывает его.
 */
export interface AppearanceColors {
  /** Фон страницы; у Инея и Линзы — градиент. */
  bg: string;
  /** Сплошной фолбэк фона там, где градиент неуместен. */
  bgS: string;
  surface: string;
  /**
   * Поверхность всплывающей панели (список селекта).
   *
   * У плоских стилистик совпадает с `surface`. У Инея и Линзы — своя, более
   * прозрачная: панель висит порталом над страницей, а не внутри карточки, и
   * карточная полупрозрачность на таком фоне читалась бы мутным пятном.
   * Выводится `resolveSchemeColors`, в данных не задаётся.
   */
  sfDD: string;
  /** Вторая поверхность: инпуты, подложки. */
  s2: string;
  /** Основной текст. */
  ink: string;
  /** Вторичный текст. */
  sub: string;
  line: string;
  accent: string;
  /** Акцент для текста и ссылок; отличается от `accent` только там, где заливка светла для текста. */
  accT: string;
  /** Текст на акцентной заливке. */
  accInk: string;
  ok: string;
  warn: string;
  err: string;
  /** Фоновая текстура-сетка или `none`. */
  tex: string;
}

/**
 * Цвета так, как они лежат в данных: `bgS` и `accT` необязательны, их выводит
 * `resolveSchemeColors` из `bg` и `accent`. Фолбэк применяется **после** слияния
 * со схемой — иначе запечённое в базу значение перебило бы акцент палитры.
 */
export type AppearanceColorsInput = Omit<AppearanceColors, 'bgS' | 'accT' | 'sfDD'> &
  Partial<Pick<AppearanceColors, 'bgS' | 'accT'>>;

/** Схемы 1–2 переопределяют базу частично (ADR-026, решение 2). */
export type AppearanceColorsOverride = Partial<AppearanceColorsInput>;

/**
 * Двадцать пять токенов формы: зависят только от стилистики, поэтому
 * объявляются четырьмя блоками `:root[data-style]`.
 */
export interface AppearanceForm {
  /** Шрифт заголовков. */
  fd: string;
  /** Шрифт текста. */
  fb: string;
  /** Моноширинный шрифт. */
  fm: string;
  /** Шрифт лейблов. */
  fl: string;
  /** Вес лейблов. */
  flw: string;
  /** Вес заголовков. */
  fwd: string;
  /** `text-transform` заголовков. */
  tt: string;
  /** Множитель размера display-текста. */
  fdx: string;
  /** Радиус карточек. */
  rc: string;
  /** Радиус кнопок. */
  rb: string;
  /** Радиус полей ввода. */
  ri: string;
  /** Радиус круглого (аватары). */
  rr: string;
  /** Радиус пилюли. */
  rp: string;
  /** Толщина рамки. */
  bw: string;
  /** Толщина маркера активного пункта навигации. */
  mw: string;
  /** Сдвиг кнопки по X при наведении. */
  hx: string;
  /** Сдвиг кнопки по Y при наведении. */
  hy: string;
  /** Сдвиг карточки по X при наведении. */
  hcx: string;
  /** Сдвиг карточки по Y при наведении. */
  hcy: string;
  /** `backdrop-filter` стеклянных поверхностей. */
  bf: string;
  /**
   * `backdrop-filter` всплывающей панели (список селекта).
   *
   * Отдельный токен, а не `bf`: панель лежит порталом над всем документом и
   * размывает не соседнюю карточку, а страницу целиком — Линзе такой блюр нужен
   * слабее карточного, иначе фон под списком превращается в кашу.
   */
  bfDD: string;
  /** Анимация появления модалки. */
  mAnim: string;
  /**
   * Появление листа снизу. Отдельный токен, а не переопределение `mAnim`:
   * шторка организации на мобиле остаётся панелью и должна въезжать по-своему,
   * поэтому подменять `mAnim` на всю страницу нельзя — выбор делает компонент.
   */
  mSheet: string;
  /** Размытие самого затемнения; у плоских стилистик — `none`. */
  scrimBf: string;
  /** Анимация появления оверлея. */
  oAnim: string;
  /**
   * Выход шторки справа: у неё, в отличие от модалки, он в языке есть — свой
   * сдвиг, своя длительность и своя кривая на каждую стилистику. Кадры выхода
   * не зеркалят появление: уходит панель быстрее и с ускорением.
   */
  ovOut: string;
  /** Ширина скроллбара. */
  sbW: string;
  /** Отступ ползунка скроллбара. */
  sbB: string;
}

/** Три теневых токена. Тени — форма, но зависят и от режима: восемь блоков. */
export interface AppearanceShadowSet {
  /** Тень поверхностей. */
  sh: string;
  /** Малая тень (кнопки). */
  shS: string;
  /** Внутренняя тень полей ввода. */
  shI: string;
}

export type AppearanceShadows = Record<AppearanceMode, AppearanceShadowSet>;

/** Одна стилистика целиком: подписи, форма, тени и три схемы цвета. */
export interface AppearanceStyleDefinition {
  /** Подпись стилистики из прототипа; экран оформления берёт её отсюда. */
  label: string;
  description: string;
  /** Имена схем `0…2`; порядковый номер через границу стилистики ничего не значит. */
  schemes: [string, string, string];
  form: AppearanceForm;
  shadows: AppearanceShadows;
  /** Схема `0` — собственная палитра стилистики. */
  colors: Record<AppearanceMode, AppearanceColorsInput>;
  /** Схемы `1` и `2` — частичные переопределения поверх схемы `0`. */
  palettes: [
    Record<AppearanceMode, AppearanceColorsOverride>,
    Record<AppearanceMode, AppearanceColorsOverride>,
  ];
}
