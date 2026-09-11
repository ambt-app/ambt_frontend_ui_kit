/**
 * Контраст по WCAG 2 для тестов оформления.
 *
 * Токены кита лежат строками: сплошной `#RRGGBB`, полупрозрачный `rgba(…)` у
 * стеклянных поверхностей и `linear-gradient(…)` у их фона. Здесь только то,
 * что нужно, чтобы свести такую строку к сплошному цвету и посчитать отношение
 * яркостей: наложение по альфе и опорные точки градиента.
 */
export type Rgb = [number, number, number];
type Rgba = [number, number, number, number];

const parse = (color: string): Rgba => {
  const value = color.trim();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
      1,
    ];
  }
  const match = value.match(/^rgba?\(([^)]+)\)$/);
  if (!match) {
    throw new Error(`не цвет: ${color}`);
  }
  const [r, g, b, a = 1] = (match[1] as string).split(',').map(Number.parseFloat);
  return [r as number, g as number, b as number, a];
};

/** Сплошной цвет, лежащий на `under`: полупрозрачный накладывается по альфе. */
export const over = (color: string | Rgba, under: Rgb): Rgb => {
  const [r, g, b, a] = typeof color === 'string' ? parse(color) : color;
  return [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a)];
};

/** Тон с прозрачностью — `color-mix(in srgb, var(--x) 12%, transparent)`. */
export const tint = (color: string, alpha: number): Rgba => {
  const [r, g, b] = parse(color);
  return [r, g, b, alpha];
};

/**
 * Опорные цвета фона: сплошной фон — он сам, градиент — каждая его точка.
 * Текст на градиенте проверяется по худшей точке.
 */
export const backdropStops = (background: string): Rgb[] =>
  background.startsWith('#')
    ? [over(background, [0, 0, 0])]
    : (background.match(/#[0-9A-Fa-f]{6}/g) ?? []).map((stop) => over(stop, [0, 0, 0]));

const channel = (value: number): number => {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const luminance = ([r, g, b]: Rgb): number =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/** Отношение контраста, 1…21. */
export const contrastRatio = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};
