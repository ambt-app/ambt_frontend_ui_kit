import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APPEARANCE_SCHEME_COUNT, APPEARANCE_STYLE_ORDER } from '../../core/Appearance';

/**
 * Инвариант сгенерированного CSS.
 *
 * `tokens:check` ловит «забыли перегенерить», этот тест — «генератор сломан»:
 * неполный блок или потерянный префикс `:root` дифф не показывает, а на экране
 * видны только на той из двадцати четырёх комбинаций, где значение разошлось.
 */
// От корня проекта, а не от `import.meta.url`: под jsdom он не файловый URL.
const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

// 18: к цветам добавились поверхность оверлея `sfM`, подпись на заливке
// ошибки `errInk` (ADR-034) и подложка листа `sheet` (ADR-071).
const COLOR_TOKENS = 18;
// 32, а не 28: к форме добавились четыре токена ховера карточной поверхности
// (`chT`/`chO`/`chBf`/`chTr`) — стилистики отзываются на наведение разными
// свойствами, и списком свойств с кривой тоже управляет стилистика.
const FORM_TOKENS = 32;
const SHADOW_TOKENS = 3;
// Три ховер-токена, которым мало стилистики: тень, заливка и цвет рамки зависят
// ещё и от режима. Едут в блоке теней, своих селекторов не заводят.
const HOVER_TOKENS = 3;
/** Производные: --warnBg и --warnLine (ADR-079), --accSoft (K-58). */
const DERIVED_TOKENS = 3;
const MODES = ['light', 'dark'] as const;

/** Тела правил по селектору: `:root[…] { … }`. */
const ruleBody = (selector: string): string | null => {
  const escaped = selector.replace(/[[\]().*+?^$|\\{}]/g, '\\$&');
  const match = css.match(new RegExp(`^${escaped} \\{\\n([\\s\\S]*?)\\n\\}$`, 'm'));

  return match?.[1] ?? null;
};

const countTokens = (body: string): number =>
  body.split('\n').filter((line) => line.startsWith('  --')).length;

describe('tokens.css', () => {
  it('блоков ровно 38: дефолт, тёмная схема контролов, 4 формы, 8 теней, 24 цвета', () => {
    const selectors = css.match(/^:root[^\n{]*\{/gm) ?? [];

    expect(selectors).toHaveLength(
      1 + 1 + 4 + 8 + APPEARANCE_STYLE_ORDER.length * APPEARANCE_SCHEME_COUNT * 2,
    );
  });

  it('`:root` несёт полный набор из 58 токенов и светлую схему контролов', () => {
    const body = ruleBody(':root');

    expect(body).not.toBeNull();
    expect(countTokens(body as string)).toBe(
      COLOR_TOKENS + FORM_TOKENS + SHADOW_TOKENS + HOVER_TOKENS + DERIVED_TOKENS,
    );
    expect(body).toContain('color-scheme: light;');
  });

  it('подложка помехи в тёмном режиме — своя доля --warn (WARN_BG_PERCENT)', () => {
    expect(ruleBody(':root')).toContain(
      '--warnBg: color-mix(in srgb, var(--warn) 10%, var(--surface));',
    );
    expect(ruleBody(':root[data-mode="dark"]')).toContain(
      '--warnBg: color-mix(in srgb, var(--warn) 6%, var(--surface));',
    );
  });

  it('подложка своего сообщения — одна формула от --accent и --surface на все сочетания', () => {
    expect(ruleBody(':root')).toContain(
      '--accSoft: color-mix(in srgb, var(--accent) 10%, var(--surface));',
    );
    // Не перекрывается ни режимом, ни стилистикой: считается на том же `:root`,
    // где перекрыты `--accent` и `--surface`.
    expect(css.match(/--accSoft:/g)).toHaveLength(1);
  });

  it('каждая стилистика объявляет все токены формы', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      const body = ruleBody(`:root[data-style="${style}"]`);

      expect(body, style).not.toBeNull();
      expect(countTokens(body as string), style).toBe(FORM_TOKENS);
    }
  });

  it('каждая пара стилистика × режим объявляет все тени и ховер режима', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      for (const mode of MODES) {
        const body = ruleBody(`:root[data-style="${style}"][data-mode="${mode}"]`);

        expect(body, `${style}·${mode}`).not.toBeNull();
        expect(countTokens(body as string), `${style}·${mode}`).toBe(SHADOW_TOKENS + HOVER_TOKENS);
      }
    }
  });

  it('каждое из 24 сочетаний объявляет полный набор цветов — слияние схем запечено', () => {
    for (const style of APPEARANCE_STYLE_ORDER) {
      for (let scheme = 0; scheme < APPEARANCE_SCHEME_COUNT; scheme += 1) {
        for (const mode of MODES) {
          const key = `${style}·${scheme}·${mode}`;
          const body = ruleBody(
            `:root[data-style="${style}"][data-scheme="${scheme}"][data-mode="${mode}"]`,
          );

          expect(body, key).not.toBeNull();
          expect(countTokens(body as string), key).toBe(COLOR_TOKENS);
        }
      }
    }
  });

  it('перекрытия начинаются с `:root` — иначе их бьёт порядок правил в файле', () => {
    // Голый [data-style] весит (0,1,0) — ровно столько же, сколько :root.
    expect(css).not.toMatch(/^\[data-(style|scheme|mode)/m);
  });

  it('тени Бетона ссылаются на цветовые токены и резолвятся лениво', () => {
    expect(ruleBody(':root[data-style="brut"][data-mode="light"]')).toContain(
      '4px 4px 0 var(--ink)',
    );
    expect(ruleBody(':root[data-style="brut"][data-mode="dark"]')).toContain(
      '4px 4px 0 var(--accent)',
    );
  });

  it('ховер Бетона ссылается на цветовые токены, как и его тень', () => {
    expect(ruleBody(':root[data-style="brut"][data-mode="light"]')).toContain(
      '7px 7px 0 var(--ink)',
    );
    expect(ruleBody(':root[data-style="brut"][data-mode="dark"]')).toContain(
      '7px 7px 0 var(--accent)',
    );
  });

  it('ховер Верстака — обводка вместо движения, и перехода у него нет', () => {
    const body = ruleBody(':root[data-style="tool"]');

    expect(body).toContain('--chT: none;');
    expect(body).toContain('--chO: 1px dashed var(--sub);');
    expect(body).toContain('--chTr: none;');
  });

  it('в файле нет незаполненных значений', () => {
    expect(css).not.toMatch(/--[\w-]+:\s*(undefined|null|;)/);
  });
});
