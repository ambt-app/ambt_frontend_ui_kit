import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import {
  APPEARANCE_SCHEME_COUNT,
  APPEARANCE_STYLE_ORDER,
  APPEARANCE_STYLES,
  type AppearanceMode,
} from '../../core';

/**
 * Витрина токенного слоя: первая проверка любой комбинации осей без перебора
 * компонентов. Всё красится каскадом от текущих значений тулбара — стори сама
 * не знает, какая комбинация выбрана.
 */
const meta = {
  title: 'Showcase/Tokens',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COLOR_TOKENS = [
  'bg',
  'bgS',
  'surface',
  's2',
  'ink',
  'sub',
  'line',
  'accent',
  'accT',
  'accSoft',
  'accInk',
  'ok',
  'warn',
  'warnBg',
  'warnLine',
  'err',
] as const;

const label: React.CSSProperties = {
  fontFamily: 'var(--fm)',
  fontSize: 11,
  color: 'var(--sub)',
};

const swatchGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
  gap: 12,
};

export const Swatches: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 28, fontFamily: 'var(--fb)', color: 'var(--ink)' }}>
      <section>
        <h2
          style={{
            fontFamily: 'var(--fd)',
            fontWeight: 'var(--fwd)' as never,
            textTransform: 'var(--tt)' as never,
          }}
        >
          Цвет
        </h2>
        <div style={swatchGrid}>
          {COLOR_TOKENS.map((token) => (
            <figure key={token} style={{ margin: 0 }}>
              <div
                style={{
                  height: 48,
                  background: `var(--${token})`,
                  border: 'var(--bw) solid var(--line)',
                  borderRadius: 'var(--rc)',
                }}
              />
              <figcaption style={label}>--{token}</figcaption>
            </figure>
          ))}
          <figure style={{ margin: 0 }}>
            <div
              style={{
                height: 48,
                background: 'var(--tex), var(--bgS)',
                border: 'var(--bw) solid var(--line)',
                borderRadius: 'var(--rc)',
              }}
            />
            <figcaption style={label}>--tex</figcaption>
          </figure>
        </div>
      </section>

      <section>
        <h2
          style={{
            fontFamily: 'var(--fd)',
            fontWeight: 'var(--fwd)' as never,
            textTransform: 'var(--tt)' as never,
          }}
        >
          Форма
        </h2>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          {(['rc', 'rb', 'ri'] as const).map((token) => (
            <figure key={token} style={{ margin: 0 }}>
              <div
                style={{
                  width: 72,
                  height: 48,
                  background: 'var(--surface)',
                  border: 'var(--bw) solid var(--line)',
                  borderRadius: `var(--${token})`,
                  boxShadow: 'var(--sh)',
                }}
              />
              <figcaption style={label}>--{token} · --sh</figcaption>
            </figure>
          ))}
          <figure style={{ margin: 0 }}>
            <div
              style={{
                width: 48,
                height: 48,
                background: 'var(--s2)',
                border: 'var(--bw) solid var(--line)',
                borderRadius: 'var(--rr)',
                boxShadow: 'var(--shI)',
              }}
            />
            <figcaption style={label}>--rr · --shI</figcaption>
          </figure>
          <figure style={{ margin: 0 }}>
            <div
              style={{
                width: 96,
                height: 32,
                background: 'var(--accent)',
                color: 'var(--accInk)',
                borderRadius: 'var(--rp)',
                boxShadow: 'var(--shS)',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--fb)',
                fontSize: 13,
              }}
            >
              пилюля
            </div>
            <figcaption style={label}>--rp · --shS · --accInk</figcaption>
          </figure>
        </div>
      </section>

      <section>
        <h2
          style={{
            fontFamily: 'var(--fd)',
            fontWeight: 'var(--fwd)' as never,
            textTransform: 'var(--tt)' as never,
          }}
        >
          Типографика
        </h2>
        <p
          style={{
            fontFamily: 'var(--fd)',
            fontWeight: 'var(--fwd)' as never,
            fontSize: 'calc(24px * var(--fdx))',
            textTransform: 'var(--tt)' as never,
            margin: 0,
          }}
        >
          Display — var(--fd)
        </p>
        <p style={{ fontFamily: 'var(--fb)', margin: '6px 0 0' }}>
          Body — var(--fb): обычный текст интерфейса.
        </p>
        <p style={{ fontFamily: 'var(--fm)', margin: '6px 0 0', fontSize: 12 }}>
          Mono — var(--fm): AMB-214 · до 29.08
        </p>
        <p
          style={{
            fontFamily: 'var(--fl)',
            fontWeight: 'var(--flw)' as never,
            margin: '6px 0 0',
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--sub)',
          }}
        >
          Лейбл — var(--fl)
        </p>
      </section>
    </div>
  ),
};

/** Компактная ячейка для матрицы 24 сочетаний: фон, поверхность, акцент, статусы. */
export const Cell: Story = {
  render: () => (
    <div
      style={{
        fontFamily: 'var(--fb)',
        color: 'var(--ink)',
        display: 'grid',
        gap: 8,
      }}
    >
      <div
        style={{
          background: 'var(--surface)',
          border: 'var(--bw) solid var(--line)',
          borderRadius: 'var(--rc)',
          boxShadow: 'var(--sh)',
          backdropFilter: 'var(--bf)' as never,
          padding: 12,
          display: 'grid',
          gap: 8,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--fd)',
            fontWeight: 'var(--fwd)' as never,
            textTransform: 'var(--tt)' as never,
          }}
        >
          Поверхность
        </span>
        <span style={{ color: 'var(--sub)', fontSize: 13 }}>Вторичный текст</span>
        <span
          style={{
            justifySelf: 'start',
            background: 'var(--accent)',
            color: 'var(--accInk)',
            borderRadius: 'var(--rb)',
            boxShadow: 'var(--shS)',
            padding: '6px 12px',
            fontSize: 13,
          }}
        >
          Кнопка
        </span>
        <span style={{ display: 'flex', gap: 6 }}>
          {(['ok', 'warn', 'err'] as const).map((token) => (
            <i
              key={token}
              style={{
                width: 14,
                height: 14,
                borderRadius: 'var(--rr)',
                background: `var(--${token})`,
              }}
            />
          ))}
        </span>
      </div>
    </div>
  ),
};

/**
 * Матрица 24 сочетаний на одном экране. У каждой ячейки свой документ — это
 * единственный способ показать несколько комбинаций разом, пока токены живут
 * на :root. Оси уезжают в iframe параметром globals (формат key:value через
 * точку с запятой — parseArgsParam Storybook).
 */
export const Matrix: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(190px, 1fr))', gap: 10 }}>
      {APPEARANCE_STYLE_ORDER.flatMap((style) =>
        Array.from({ length: APPEARANCE_SCHEME_COUNT }, (_, scheme) => scheme).flatMap((scheme) =>
          (['light', 'dark'] as AppearanceMode[]).map((mode) => {
            const key = `${style}-${scheme}-${mode}`;
            const globals = `style:${style};scheme:${scheme};mode:${mode}`;

            return (
              <figure key={key} style={{ margin: 0 }}>
                <iframe
                  title={key}
                  src={`iframe.html?id=showcase-tokens--cell&viewMode=story&globals=${globals}`}
                  style={{ width: '100%', height: 190, border: 'var(--bw) solid var(--line)' }}
                />
                <figcaption style={{ fontFamily: 'var(--fm)', fontSize: 10, color: 'var(--sub)' }}>
                  {APPEARANCE_STYLES[style].label} · {APPEARANCE_STYLES[style].schemes[scheme]} ·{' '}
                  {mode}
                </figcaption>
              </figure>
            );
          }),
        ),
      )}
    </div>
  ),
};
