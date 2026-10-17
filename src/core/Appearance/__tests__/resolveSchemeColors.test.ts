import { describe, expect, it } from 'vitest';
import { APPEARANCE_SCHEME_COUNT, APPEARANCE_STYLE_ORDER, APPEARANCE_STYLES } from '../model/data';
import type { AppearanceColors, AppearanceMode, AppearanceScheme } from '../model/types';
import { resolveSchemeColors } from '../utils/resolveSchemeColors';

const COLOR_KEYS: (keyof AppearanceColors)[] = [
  'bg',
  'bgS',
  'surface',
  'sfDD',
  'sfM',
  'sheet',
  's2',
  'ink',
  'sub',
  'line',
  'accent',
  'accT',
  'accInk',
  'errInk',
  'ok',
  'warn',
  'err',
  'tex',
];
const SCHEMES: AppearanceScheme[] = [0, 1, 2];
const MODES: AppearanceMode[] = ['light', 'dark'];

describe('resolveSchemeColors', () => {
  it('схема 0 — собственная палитра стилистики, без наложений', () => {
    expect(resolveSchemeColors('tool', 0, 'light').accent).toBe(
      APPEARANCE_STYLES.tool.colors.light.accent,
    );
  });

  it('схема накладывается частично: незаданное берётся из схемы 0', () => {
    // «Пламя» в свету не задаёт ни `ink`, ни `line` (ADR-026, решение 2).
    const flame = resolveSchemeColors('brut', 1, 'light');

    expect(APPEARANCE_STYLES.brut.palettes[0].light.ink).toBeUndefined();
    expect(flame.ink).toBe(APPEARANCE_STYLES.brut.colors.light.ink);
    expect(flame.accent).toBe(APPEARANCE_STYLES.brut.palettes[0].light.accent);
  });

  it('`accT` считается после слияния, а не запекается в схему 0', () => {
    // В тёмном Верстаке `accT` не задан нигде, значит он обязан следовать
    // акценту выбранной схемы. Запеки мы фолбэк в базу — «Сталь» получила бы
    // зелёный текстовый акцент «Хвои».
    const steel = resolveSchemeColors('tool', 1, 'dark');

    expect(APPEARANCE_STYLES.tool.colors.dark.accT).toBeUndefined();
    expect(steel.accT).toBe(steel.accent);
    expect(steel.accT).not.toBe(APPEARANCE_STYLES.tool.colors.dark.accent);
  });

  it('явный `accT` схемы 0 не протекает в схемы 1–2', () => {
    // В светлом Верстаке `accT` задан явно — затемнён ради контраста (ADR-034).
    // Схемам без собственного `accT` его фолбэк на свой акцент закреплён явно:
    // иначе «Сталь» унаследовала бы зелёный текстовый акцент «Хвои».
    const steel = resolveSchemeColors('tool', 1, 'light');

    expect(APPEARANCE_STYLES.tool.colors.light.accT).toBeDefined();
    expect(steel.accT).toBe(steel.accent);
  });

  it('`accT` со своим значением переживает слияние', () => {
    expect(resolveSchemeColors('brut', 0, 'light').accT).toBe(
      APPEARANCE_STYLES.brut.colors.light.accT,
    );
    expect(resolveSchemeColors('brut', 0, 'light').accT).not.toBe(
      APPEARANCE_STYLES.brut.colors.light.accent,
    );
  });

  it('`bgS` подставляется из `bg` там, где сплошного фолбэка нет', () => {
    const tool = resolveSchemeColors('tool', 0, 'light');
    const frost = resolveSchemeColors('frost', 0, 'light');

    expect(tool.bgS).toBe(tool.bg);
    expect(frost.bg).toContain('linear-gradient');
    expect(frost.bgS).not.toBe(frost.bg);
  });

  it('поверхность оверлея плотнее карточной только в светлом стекле', () => {
    // Панель модалки лежит над скримом: в светлом Инее и Линзе карточная
    // полупрозрачность дала бы серую подложку (ADR-034). В тёмном режиме и у
    // плоских стилистик панель — обычная поверхность.
    for (const style of ['frost', 'glass'] as const) {
      const light = resolveSchemeColors(style, 0, 'light');
      const dark = resolveSchemeColors(style, 0, 'dark');

      expect(light.sfM, style).not.toBe(light.surface);
      expect(dark.sfM, style).toBe(dark.surface);
    }
    const tool = resolveSchemeColors('tool', 0, 'light');
    expect(tool.sfM).toBe(tool.surface);
  });

  it('подпись на заливке ошибки следует `accInk`, пока своя не задана', () => {
    // У Верстака своей нет — кнопка error подписана тем же, что primary.
    const tool = resolveSchemeColors('tool', 0, 'light');
    expect(tool.errInk).toBe(tool.accInk);
    // У Бетона `accInk` тёмный под жёлтый акцент; на тёмно-красной заливке
    // подпись своя, светлая (ADR-034).
    const signal = resolveSchemeColors('brut', 0, 'light');
    expect(signal.errInk).not.toBe(signal.accInk);
  });

  // Лист страницы вики (ADR-071, решение 1): непрозрачен везде — узор `--tex`
  // под ним не виден; у плоских стилистик это сама поверхность.
  it('даёт непрозрачную подложку листа во всех 24 сочетаниях', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      for (let scheme = 0; scheme < APPEARANCE_SCHEME_COUNT; scheme += 1) {
        for (const mode of MODES) {
          const colors = resolveSchemeColors(style, scheme as AppearanceScheme, mode);
          expect(colors.sheet, `${style}·${scheme}·${mode}`).toMatch(/^#[0-9A-Fa-f]{6}$/);
          if (colors.surface.startsWith('#')) {
            expect(colors.sheet, `${style}·${scheme}·${mode}`).toBe(colors.surface);
          }
        }
      }
    }
    // Иней светлый: белая вуаль 0.42 на сплошном фоне схемы #E9E7E1.
    expect(resolveSchemeColors('frost', 0, 'light').sheet).toBe('#F2F1EE');
  });

  it('каждое из 24 сочетаний даёт полный набор из восемнадцати токенов', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      for (const scheme of SCHEMES) {
        for (const mode of MODES) {
          const colors = resolveSchemeColors(style, scheme, mode);

          expect(Object.keys(colors).sort()).toStrictEqual([...COLOR_KEYS].sort());
          for (const key of COLOR_KEYS) {
            expect(colors[key], `${style}·${scheme}·${mode} → ${key}`).toBeTruthy();
          }
          // sfDD у стеклянных стилистик считается из bgS разбором hex. Палитра,
          // забывшая bgS, даст градиент из bg и молча превратится в
          // `rgba(NaN,NaN,NaN,…)` — строку истинную, но не цвет: панель списка
          // станет полностью прозрачной. Ловим формат, а не truthy.
          expect(colors.sfDD, `${style}·${scheme}·${mode} → sfDD`).toMatch(
            /^(#[0-9a-fA-F]{3,8}|rgba?\(\d+(\.\d+)?(,\s*\d+(\.\d+)?){2}(,\s*[\d.]+)?\))$/,
          );
        }
      }
    }
  });
});

describe('APPEARANCE_STYLES', () => {
  it('у каждой стилистики три схемы: собственная палитра плюс две частичные', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      expect(APPEARANCE_STYLES[style].schemes).toHaveLength(APPEARANCE_SCHEME_COUNT);
      expect(APPEARANCE_STYLES[style].palettes).toHaveLength(APPEARANCE_SCHEME_COUNT - 1);
    }
  });

  it('тени Бетона ссылаются на цветовые токены, а не на литералы', () => {
    // Прототип считает их в JS от текущего цвета; в CSS это строка с var(),
    // которая резолвится лениво и потому следует за схемой (ADR-026, следствия).
    expect(APPEARANCE_STYLES.brut.shadows.light.sh).toBe('4px 4px 0 var(--ink)');
    expect(APPEARANCE_STYLES.brut.shadows.dark.sh).toBe('4px 4px 0 var(--accent)');
  });
});
