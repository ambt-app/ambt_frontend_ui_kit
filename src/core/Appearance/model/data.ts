/**
 * Данные оформления: четыре стилистики × три схемы × два режима (ADR-026).
 *
 * Источник — прототип `Ambt Редизайн v3.dc.html` (снимок 25.08.2026 19:46,
 * функции `themes()` и `palettes()`), перенесён одноразовым экстрактором и
 * сверен со «Спекой токенов v2». После переноса источник правды — этот файл:
 * правка дизайна = правка данных здесь и `pnpm tokens:gen`.
 *
 * Частичность схем 1–2 сохранена намеренно: она свойство исходных данных.
 * Полный набор цветов собирает `resolveSchemeColors`, а в CSS слияние
 * запекается генератором (ADR-026, решение 2).
 *
 * Текстовые токены (`sub`, `accT`, `ok`, `warn`, `err`, `accInk`) местами темнее
 * или светлее прототипа: мелкий текст держит 4.5:1 на каждой своей подложке
 * (ADR-034). Сдвиг — только светлоты в OKLCH, тон тот же. Там, где `accT`
 * раньше следовал акценту, он задан явно, а схемам 1–2 без своего `accT`
 * фолбэк закреплён их же акцентом — иначе они унаследовали бы `accT` схемы 0.
 *
 * В тёмных схемах Инея и Линзы текстовые токены светлее и первого прохода
 * ADR-034. Интерактивная карточка под курсором наливается `--chBg`, у тёмного
 * стекла он светлее покоя, и мелкий текст на плашке `--s2` поверх него (метка
 * задачи) давал 3.78–4.32. Сдвиг тот же — светлота OKLCH до порога 4.6; у
 * каждого значения рядом записаны прототипное «было» и контраст.
 * Сторож — `__tests__/contrast.test.ts`.
 */
import type {
  AppearanceForm,
  AppearanceHover,
  AppearanceMode,
  AppearanceShadows,
  AppearanceStyle,
  AppearanceStyleDefinition,
} from './types';

export const APPEARANCE_STYLE_ORDER = [
  'tool',
  'brut',
  'frost',
  'glass',
] as const satisfies readonly AppearanceStyle[];

/** Число схем у каждой стилистики; `data-scheme` — индекс `0…2` (ADR-026, решение 2). */
export const APPEARANCE_SCHEME_COUNT = 3;

export const APPEARANCE_STYLES: Record<AppearanceStyle, AppearanceStyleDefinition> = {
  tool: {
    label: 'Верстак',
    description: 'Индустриальная плоскость: моно-разметка, тонкие линии, ничего лишнего.',
    schemes: ['Хвоя', 'Сталь', 'Охра'],
    form: {
      fd: "'Geologica',sans-serif",
      fb: "'IBM Plex Sans',sans-serif",
      fm: "'IBM Plex Mono',monospace",
      fl: "'IBM Plex Mono',monospace",
      flw: '500',
      fwd: '600',
      tt: 'none',
      fdx: '1',
      rc: '2px',
      rb: '2px',
      ri: '2px',
      rr: '50%',
      rp: '999px',
      bw: '1px',
      mw: '2px',
      hx: '0px',
      hy: '-1px',
      hcx: '0px',
      hcy: '-2px',
      chT: 'none',
      chO: '1px dashed var(--sub)',
      chBf: 'var(--bf)',
      chTr: 'none',
      bf: 'none',
      bfDD: 'none',
      mAnim: 'omTool .18s cubic-bezier(.2,.9,.25,1)',
      mSheet: 'omSheetTool .22s cubic-bezier(.2,.9,.25,1)',
      scrimBf: 'none',
      oAnim: 'omFade .15s ease-out',
      ovOut: 'omOvOutTool .18s cubic-bezier(.4,0,.9,.6) forwards',
      sbW: '10px',
      sbB: '2px',
    } satisfies AppearanceForm,
    shadows: {
      light: {
        sh: 'none',
        shS: 'none',
        shI: 'none',
      },
      dark: {
        sh: 'none',
        shS: 'none',
        shI: 'none',
      },
    } satisfies AppearanceShadows,
    hover: {
      light: {
        chSh: 'var(--sh)',
        chBg: 'var(--surface)',
        chBr: 'var(--ink)',
      },
      dark: {
        chSh: 'var(--sh)',
        chBg: 'var(--surface)',
        chBr: 'var(--ink)',
      },
    } satisfies AppearanceHover,
    colors: {
      light: {
        bg: '#ECEAE4',
        surface: '#F3F1EB',
        s2: '#E4E1D8',
        ink: '#1A1917',
        sub: '#625E55',
        line: '#C6C2B8',
        accent: '#2F7D46',
        accT: '#1E6E38',
        accInk: '#F4F2EB',
        ok: '#1B6D37',
        warn: '#765B03',
        err: '#A23E24',
        tex: 'repeating-linear-gradient(0deg,rgba(26,25,23,0.035) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(26,25,23,0.035) 0 1px,transparent 1px 48px)',
      },
      dark: {
        bg: '#191816',
        surface: '#201F1C',
        s2: '#282621',
        ink: '#E9E7E0',
        sub: '#999589',
        line: '#3A3833',
        accent: '#5FAE78',
        accInk: '#141310',
        ok: '#5FAE78',
        warn: '#C79A3B',
        err: '#D8795D',
        tex: 'repeating-linear-gradient(0deg,rgba(233,231,224,0.03) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(233,231,224,0.03) 0 1px,transparent 1px 48px)',
      },
    },
    palettes: [
      {
        light: {
          bg: '#E7EAEC',
          surface: '#EFF2F4',
          s2: '#DEE3E7',
          ink: '#161B1F',
          sub: '#546069',
          line: '#BCC6CD',
          accent: '#2B5E8C',
          accT: '#2B5E8C',
          accInk: '#EFF3F6',
          ok: '#176B4A',
          warn: '#705D04',
          err: '#9E412A',
          tex: 'repeating-linear-gradient(0deg,rgba(22,27,31,0.04) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(22,27,31,0.04) 0 1px,transparent 1px 48px)',
        },
        dark: {
          bg: '#14181B',
          surface: '#1B2024',
          s2: '#232930',
          ink: '#E4E9ED',
          sub: '#8C98A2',
          line: '#333C44',
          accent: '#6FA3CF',
          accInk: '#10151A',
          ok: '#5FA88A',
          warn: '#C0A44E',
          err: '#D67A61',
          tex: 'repeating-linear-gradient(0deg,rgba(228,233,237,0.03) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(228,233,237,0.03) 0 1px,transparent 1px 48px)',
        },
      },
      {
        light: {
          bg: '#EDE8DF',
          surface: '#F4F0E8',
          s2: '#E5DFD2',
          ink: '#1C1813',
          sub: '#645C4F',
          line: '#CBC2B2',
          accent: '#B4571C',
          accT: '#9E4502',
          accInk: '#FDF5ED',
          ok: '#4A671D',
          warn: '#785901',
          err: '#A53726',
          tex: 'repeating-linear-gradient(0deg,rgba(28,24,19,0.04) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(28,24,19,0.04) 0 1px,transparent 1px 48px)',
        },
        dark: {
          bg: '#1A1713',
          surface: '#211E19',
          s2: '#2A251E',
          ink: '#EAE5DC',
          sub: '#9E9584',
          line: '#3D372E',
          accent: '#D98A4A',
          accInk: '#1A130C',
          ok: '#94AC5C',
          warn: '#CBA43F',
          err: '#DF735D',
          tex: 'repeating-linear-gradient(0deg,rgba(234,229,220,0.03) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(234,229,220,0.03) 0 1px,transparent 1px 48px)',
        },
      },
    ],
  },
  brut: {
    label: 'Бетон',
    description: 'Жёсткие рамки, плакатная типографика, резкие тени без полутонов.',
    schemes: ['Сигнал', 'Пламя', 'Волна'],
    form: {
      fd: "'Rubik',sans-serif",
      fb: "'Rubik',sans-serif",
      fm: "'IBM Plex Mono',monospace",
      fl: "'IBM Plex Mono',monospace",
      flw: '500',
      fwd: '900',
      tt: 'uppercase',
      fdx: '1',
      rc: '0px',
      rb: '0px',
      ri: '0px',
      rr: '0',
      rp: '0px',
      bw: '2px',
      mw: '4px',
      hx: '-1px',
      hy: '-1px',
      hcx: '-2px',
      hcy: '-2px',
      chT: 'translate(-3px,-3px)',
      chO: 'none',
      chBf: 'var(--bf)',
      chTr: 'transform .12s steps(2,end), box-shadow .12s steps(2,end)',
      bf: 'none',
      bfDD: 'none',
      mAnim: 'omBrut .18s linear',
      mSheet: 'omSheetBrut .2s linear',
      scrimBf: 'none',
      oAnim: 'none',
      ovOut: 'omOvOutBrut .12s linear forwards',
      sbW: '12px',
      sbB: '0px',
    } satisfies AppearanceForm,
    shadows: {
      light: {
        sh: '4px 4px 0 var(--ink)',
        shS: '2px 2px 0 var(--ink)',
        shI: 'none',
      },
      dark: {
        sh: '4px 4px 0 var(--accent)',
        shS: '2px 2px 0 var(--accent)',
        shI: 'none',
      },
    } satisfies AppearanceShadows,
    hover: {
      light: {
        chSh: '7px 7px 0 var(--ink)',
        chBg: 'var(--surface)',
        chBr: 'var(--line)',
      },
      dark: {
        chSh: '7px 7px 0 var(--accent)',
        chBg: 'var(--surface)',
        chBr: 'var(--line)',
      },
    } satisfies AppearanceHover,
    colors: {
      light: {
        bg: '#F2ECDB',
        surface: '#FFFDF4',
        s2: '#F7F2E3',
        ink: '#141414',
        sub: '#4A4A44',
        line: '#141414',
        accent: '#FFD42B',
        accT: '#816605',
        accInk: '#141414',
        errInk: '#FFFDF4',
        ok: '#086F2C',
        warn: '#924F06',
        err: '#BC051C',
        tex: 'none',
      },
      dark: {
        bg: '#151515',
        surface: '#1E1E1E',
        s2: '#262626',
        ink: '#F2ECDB',
        sub: '#A5A199',
        line: '#F2ECDB',
        accent: '#FFD42B',
        accInk: '#141414',
        ok: '#4FC06F',
        warn: '#F0A24A',
        err: '#F16161',
        tex: 'none',
      },
    },
    palettes: [
      {
        light: {
          bg: '#F4E7E0',
          surface: '#FFFBF6',
          s2: '#FBEDE4',
          sub: '#54463F',
          accent: '#DC3320',
          accT: '#B8220F',
          accInk: '#FFFDF4',
          ok: '#056D33',
          warn: '#895105',
          err: '#B32418',
        },
        dark: {
          bg: '#181212',
          surface: '#211A1A',
          s2: '#2A2020',
          ink: '#F4E7E0',
          sub: '#A89A93',
          line: '#F4E7E0',
          accent: '#FF5A47',
          accInk: '#141414',
          ok: '#4FC06F',
          warn: '#F0A24A',
          err: '#FF7A6A',
        },
      },
      {
        light: {
          bg: '#E2ECF4',
          surface: '#F8FBFF',
          s2: '#EAF2F9',
          ink: '#10161C',
          sub: '#44525E',
          line: '#10161C',
          accent: '#7CC0FF',
          accT: '#1D5D96',
          accInk: '#10161C',
          errInk: '#F8FBFF',
          ok: '#096D41',
          warn: '#815700',
          err: '#B81525',
        },
        dark: {
          bg: '#101418',
          surface: '#181E24',
          s2: '#202830',
          ink: '#E2ECF4',
          sub: '#93A2B0',
          line: '#E2ECF4',
          accent: '#69B7FF',
          accInk: '#101418',
          ok: '#45C284',
          warn: '#F0B44A',
          err: '#FF6B6B',
        },
      },
    ],
  },
  frost: {
    label: 'Иней',
    description: 'Морозное стекло на строгой сетке: структура Верстака, глубина света.',
    schemes: ['Мох', 'Лёд', 'Глина'],
    form: {
      fd: "'Geologica',sans-serif",
      fb: "'IBM Plex Sans',sans-serif",
      fm: "'IBM Plex Mono',monospace",
      fl: "'IBM Plex Mono',monospace",
      flw: '500',
      fwd: '600',
      tt: 'none',
      fdx: '1',
      rc: '10px',
      rb: '8px',
      ri: '8px',
      rr: '50%',
      rp: '999px',
      bw: '1px',
      mw: '3px',
      hx: '0px',
      hy: '-1px',
      hcx: '0px',
      hcy: '-2px',
      chT: 'translateY(-2px)',
      chO: 'none',
      chBf: 'blur(34px) saturate(2)',
      chTr: 'transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s cubic-bezier(.2,.8,.2,1), background .35s ease, backdrop-filter .35s ease, border-color .35s ease',
      bf: 'blur(24px) saturate(1.6)',
      bfDD: 'blur(24px) saturate(1.6)',
      mAnim: 'omFrost .34s cubic-bezier(.2,.8,.2,1)',
      mSheet: 'omSheetFrost .34s cubic-bezier(.2,.8,.2,1)',
      scrimBf: 'blur(10px) saturate(1.15)',
      oAnim: 'omFade .3s ease-out',
      ovOut: 'omOvOutFrost .3s ease-in forwards',
      sbW: '9px',
      sbB: '2px',
    } satisfies AppearanceForm,
    shadows: {
      light: {
        sh: 'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(28,27,24,0.06), 0 2px 6px rgba(28,27,24,0.06), 0 16px 40px rgba(28,27,24,0.15)',
        shS: '0 1px 2px rgba(28,27,24,0.08), 0 3px 8px rgba(28,27,24,0.08)',
        shI: 'inset 0 1px 2px rgba(28,27,24,0.06)',
      },
      dark: {
        sh: 'inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -1px 0 rgba(0,0,0,0.25), 0 2px 6px rgba(0,0,0,0.3), 0 18px 44px rgba(0,0,0,0.55)',
        shS: '0 1px 2px rgba(0,0,0,0.3), 0 3px 8px rgba(0,0,0,0.35)',
        shI: 'inset 0 1px 2px rgba(0,0,0,0.3)',
      },
    } satisfies AppearanceShadows,
    hover: {
      light: {
        chSh: 'inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(28,27,24,0.05), 0 4px 10px rgba(28,27,24,0.09), 0 26px 60px rgba(28,27,24,0.22)',
        chBg: 'rgba(255,255,255,0.66)',
        chBr: 'rgba(255,255,255,0.98)',
      },
      dark: {
        chSh: 'inset 0 1px 0 rgba(255,255,255,0.24), inset 0 -1px 0 rgba(0,0,0,0.25), 0 4px 10px rgba(0,0,0,0.35), 0 26px 60px rgba(0,0,0,0.6)',
        chBg: 'rgba(255,255,255,0.14)',
        chBr: 'rgba(255,255,255,0.32)',
      },
    } satisfies AppearanceHover,
    colors: {
      light: {
        bg: 'linear-gradient(150deg,#EFECE4 0%,#E2E6E0 48%,#EBE6DB 100%)',
        bgS: '#E9E7E1',
        surface: 'rgba(255,255,255,0.42)',
        s2: 'rgba(255,255,255,0.36)',
        ink: '#1C1B18',
        sub: '#5D5950',
        line: 'rgba(255,255,255,0.75)',
        accent: '#2F7D46',
        accT: '#176934',
        accInk: '#F6F4ED',
        ok: '#146832',
        warn: '#715702',
        err: '#9C391F',
        tex: 'repeating-linear-gradient(0deg,rgba(26,25,23,0.05) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(26,25,23,0.05) 0 1px,transparent 1px 48px)',
      },
      dark: {
        bg: 'linear-gradient(150deg,#1F1E1A 0%,#171816 48%,#201D18 100%)',
        bgS: '#1C1B18',
        surface: 'rgba(255,255,255,0.08)',
        s2: 'rgba(255,255,255,0.07)',
        ink: '#E9E7E0',
        // Светлее, чем в ADR-034: плашка --s2 на карточке под курсором держит 4.6,
        // а --chBg тёмного стекла светлее покоя. Сдвиг светлоты OKLCH, тон тот же
        // (ADR-034, решение 2); отступление от прототипа — ADR-032, решение 3.
        sub: '#C1BCB0', // прототип #918D82, было #AFAB9F; s2 на chBg 3.80 → 4.61
        line: 'rgba(255,255,255,0.18)',
        accent: '#5FAE78',
        accT: '#7ECE96', // прототип #5FAE78 (accent), было #6DBC85; s2 на chBg 3.82 → 4.64
        accInk: '#141310',
        ok: '#7ECE96', // прототип #5FAE78, было #6DBC85; s2 на chBg 3.82 → 4.64
        warn: '#E3B659', // прототип #C79A3B, было #D1A446; s2 на chBg 3.78 → 4.61
        err: '#FFA68C', // прототип #C4674C, было #F39175; s2 на chBg 3.79 → 4.61
        tex: 'repeating-linear-gradient(0deg,rgba(233,231,224,0.04) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(233,231,224,0.04) 0 1px,transparent 1px 48px)',
      },
    },
    palettes: [
      {
        light: {
          bg: 'linear-gradient(150deg,#E7EBED 0%,#DFE6EB 48%,#E5E4E9 100%)',
          bgS: '#E4E8EB',
          ink: '#191D20',
          sub: '#525B65',
          accent: '#3D6E96',
          accT: '#2E5F87',
          accInk: '#F0F5F9',
          ok: '#26654C',
          warn: '#695A0F',
          err: '#934036',
          tex: 'repeating-linear-gradient(0deg,rgba(25,29,32,0.045) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(25,29,32,0.045) 0 1px,transparent 1px 48px)',
        },
        dark: {
          bg: 'linear-gradient(150deg,#191D21 0%,#15181C 48%,#1B1D23 100%)',
          bgS: '#181C20',
          ink: '#E5E9ED',
          // Светлее, чем в ADR-034: плашка --s2 на карточке под курсором держит 4.6,
          // а --chBg тёмного стекла светлее покоя. Сдвиг светлоты OKLCH, тон тот же
          // (ADR-034, решение 2); отступление от прототипа — ADR-032, решение 3.
          sub: '#B1BDC8', // прототип #8B96A1, было #A0ABB6; s2 на chBg 3.78 → 4.62
          accent: '#7FA9CC',
          accT: '#95C1E4', // прототип #7FA9CC (accent), было #84AFD2; s2 на chBg 3.80 → 4.63
          accInk: '#101519',
          ok: '#8DC8AC', // прототип #6FA88E, было #7CB69B; s2 на chBg 3.79 → 4.62
          warn: '#D5B971', // прототип #C0A45E, было #C3A760; s2 на chBg 3.79 → 4.63
          err: '#FEA591', // прототип #C4705E, было #EB9380; s2 на chBg 3.79 → 4.62
          tex: 'repeating-linear-gradient(0deg,rgba(229,233,237,0.04) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(229,233,237,0.04) 0 1px,transparent 1px 48px)',
        },
      },
      {
        light: {
          bg: 'linear-gradient(150deg,#EFE9E2 0%,#EBE2D6 48%,#EDE4DE 100%)',
          bgS: '#ECE5DC',
          ink: '#1E1813',
          sub: '#62574A',
          accent: '#A85A38',
          accT: '#914523',
          accInk: '#FDF4EE',
          ok: '#4E6028',
          warn: '#725502',
          err: '#9E3425',
          tex: 'repeating-linear-gradient(0deg,rgba(30,24,19,0.05) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(30,24,19,0.05) 0 1px,transparent 1px 48px)',
        },
        dark: {
          bg: 'linear-gradient(150deg,#201B16 0%,#1A1512 48%,#221C15 100%)',
          bgS: '#1E1914',
          ink: '#ECE5DC',
          // Светлее, чем в ADR-034: плашка --s2 на карточке под курсором держит 4.6,
          // а --chBg тёмного стекла светлее покоя. Сдвиг светлоты OKLCH, тон тот же
          // (ADR-034, решение 2); отступление от прототипа — ADR-032, решение 3.
          sub: '#C7B9A8', // прототип #9C8F7F, было #B5A897; s2 на chBg 3.80 → 4.61
          accent: '#C98A66',
          accT: '#EFAC88', // прототип #C98A66 (accent), было #DC9B77; s2 на chBg 3.79 → 4.60
          accInk: '#1B120C',
          ok: '#B2C283', // прототип #9CAC6E, было #A1B173; s2 на chBg 3.81 → 4.61
          warn: '#DDB662', // прототип #CCA652; s2 на chBg 3.85 → 4.61
          err: '#FFA489', // прототип #CE7258, было #F09176; s2 на chBg 3.80 → 4.60
          tex: 'repeating-linear-gradient(0deg,rgba(236,229,220,0.04) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(236,229,220,0.04) 0 1px,transparent 1px 48px)',
        },
      },
    ],
  },
  glass: {
    label: 'Линза',
    description: 'Мягкое стекло: глубина, блики, округлые формы и тактильные поверхности.',
    schemes: ['Лагуна', 'Ирис', 'Мята'],
    form: {
      fd: "'Onest',sans-serif",
      fb: "'Onest',sans-serif",
      fm: "'IBM Plex Mono',monospace",
      fl: "'Onest',sans-serif",
      flw: '600',
      fwd: '600',
      tt: 'none',
      fdx: '1',
      rc: '18px',
      rb: '14px',
      ri: '12px',
      rr: '50%',
      rp: '999px',
      bw: '1px',
      mw: '3px',
      hx: '0px',
      hy: '-1px',
      hcx: '0px',
      hcy: '-2px',
      chT: 'scale(1.02)',
      chO: 'none',
      chBf: 'blur(22px) saturate(1.8)',
      chTr: 'transform .3s cubic-bezier(.34,1.56,.64,1), box-shadow .3s ease, background .3s ease, border-color .3s ease',
      bf: 'blur(18px) saturate(1.5)',
      bfDD: 'blur(10px) saturate(1.4)',
      mAnim: 'omGlass .34s cubic-bezier(.34,1.56,.64,1)',
      mSheet: 'omSheetGlass .38s cubic-bezier(.34,1.56,.64,1)',
      scrimBf: 'blur(8px) saturate(1.15)',
      oAnim: 'omFade .28s ease-out',
      ovOut: 'omOvOutGlass .28s ease-in forwards',
      sbW: '9px',
      sbB: '2px',
    } satisfies AppearanceForm,
    shadows: {
      light: {
        sh: 'inset 0 1px 0 rgba(255,255,255,0.85), 0 1px 2px rgba(38,36,31,0.05), 0 12px 28px rgba(38,36,31,0.14)',
        shS: 'inset 0 1px 0 rgba(255,255,255,0.8), 0 1px 2px rgba(38,36,31,0.06), 0 5px 12px rgba(38,36,31,0.10)',
        shI: 'inset 0 1px 3px rgba(38,36,31,0.08)',
      },
      dark: {
        sh: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 1px 2px rgba(0,0,0,0.3), 0 14px 34px rgba(0,0,0,0.5)',
        shS: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 1px 2px rgba(0,0,0,0.3), 0 5px 12px rgba(0,0,0,0.4)',
        shI: 'inset 0 1px 3px rgba(0,0,0,0.35)',
      },
    } satisfies AppearanceShadows,
    hover: {
      light: {
        chSh: 'inset 0 1px 0 rgba(255,255,255,0.95), 0 2px 4px rgba(38,36,31,0.06), 0 20px 44px rgba(38,36,31,0.2)',
        chBg: 'rgba(255,255,255,0.72)',
        chBr: 'rgba(255,255,255,0.9)',
      },
      dark: {
        chSh: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 4px rgba(0,0,0,0.3), 0 22px 48px rgba(0,0,0,0.6)',
        chBg: 'rgba(255,255,255,0.11)',
        chBr: 'rgba(255,255,255,0.22)',
      },
    } satisfies AppearanceHover,
    colors: {
      light: {
        bg: 'linear-gradient(150deg,#EDE9E2 0%,#E1E7EC 48%,#EAE2EC 100%)',
        bgS: '#E9E6E1',
        surface: 'rgba(255,255,255,0.55)',
        s2: 'rgba(255,255,255,0.5)',
        ink: '#26241F',
        sub: '#5F594F',
        line: 'rgba(255,255,255,0.7)',
        accent: '#527A8A',
        accT: '#3A6271',
        accInk: '#FCFEFF',
        ok: '#35643A',
        warn: '#765400',
        err: '#943F33',
        tex: 'none',
      },
      dark: {
        bg: 'linear-gradient(150deg,#23262B 0%,#1B2026 48%,#251F2A 100%)',
        bgS: '#20242A',
        surface: 'rgba(255,255,255,0.07)',
        s2: 'rgba(255,255,255,0.06)',
        ink: '#EDEBE6',
        // Светлее, чем в ADR-034: плашка --s2 на карточке под курсором держит 4.6,
        // а --chBg тёмного стекла светлее покоя. Сдвиг светлоты OKLCH, тон тот же
        // (ADR-034, решение 2); отступление от прототипа — ADR-032, решение 3.
        sub: '#BFB9AF', // прототип #9B968D, было #B7B2A8; s2 на chBg 4.25 → 4.60
        line: 'rgba(255,255,255,0.14)',
        accent: '#7FA6B8',
        accT: '#98C0D2', // прототип #7FA6B8 (accent), было #8EB5C7; s2 на chBg 4.09 → 4.61
        accInk: '#0F1418',
        ok: '#9DC498', // прототип #8FB48A, было #96BC91; s2 на chBg 4.23 → 4.60
        warn: '#D9B56B', // прототип #CFAC62, было #D1AE64; s2 на chBg 4.25 → 4.60
        err: '#F3A798', // прототип #C87F72, было #EB9F91; s2 на chBg 4.23 → 4.61
        tex: 'none',
      },
    },
    palettes: [
      {
        light: {
          bg: 'linear-gradient(150deg,#EAE6F0 0%,#E8DFE9 48%,#DFE3EF 100%)',
          bgS: '#E7E3EC',
          ink: '#262029',
          sub: '#5E5466',
          accent: '#7A5C8F',
          accT: '#6C4E80',
          accInk: '#FAF7FD',
          ok: '#36623B',
          warn: '#73530B',
          err: '#8F3D52',
        },
        dark: {
          bg: 'linear-gradient(150deg,#262330 0%,#1E1B28 48%,#282133 100%)',
          bgS: '#232030',
          ink: '#ECE7F1',
          // Светлее, чем в ADR-034: плашка --s2 на карточке под курсором держит 4.6,
          // а --chBg тёмного стекла светлее покоя. Сдвиг светлоты OKLCH, тон тот же
          // (ADR-034, решение 2); отступление от прототипа — ADR-032, решение 3.
          sub: '#BFB4CD', // прототип #9E93AB, было #B7ACC5; s2 на chBg 4.21 → 4.60
          accent: '#A98BC0',
          accT: '#CBADE3', // прототип #A98BC0 (accent), было #C0A2D8; s2 на chBg 4.07 → 4.60
          accInk: '#171220',
          ok: '#9CC29E', // прототип #8FB491, было #95BA97; s2 на chBg 4.22 → 4.60
          warn: '#D6B474', // прототип #CBAA6A, было #CDAC6C; s2 на chBg 4.21 → 4.61
          err: '#EFA4B7', // прототип #C87F92, было #E79CAF; s2 на chBg 4.23 → 4.62
        },
      },
      {
        light: {
          bg: 'linear-gradient(150deg,#E3EBE8 0%,#E9E8DE 48%,#DDE9EA 100%)',
          bgS: '#E4EAE6',
          ink: '#20272A',
          sub: '#505E5E',
          accent: '#347B6E',
          accT: '#1D685B',
          accInk: '#F0F8F5',
          ok: '#276747',
          warn: '#715802',
          err: '#914533',
        },
        dark: {
          bg: 'linear-gradient(150deg,#1E2726 0%,#1A211F 48%,#20282A 100%)',
          bgS: '#1E2624',
          ink: '#E8EEEC',
          // Светлее, чем в ADR-034: плашка --s2 на карточке под курсором держит 4.6,
          // а --chBg тёмного стекла светлее покоя. Сдвиг светлоты OKLCH, тон тот же
          // (ADR-034, решение 2); отступление от прототипа — ADR-032, решение 3.
          sub: '#ACBFBB', // прототип #93A5A2, было #A5B7B4; s2 на chBg 4.24 → 4.62
          accent: '#79B3A6',
          accT: '#8BC7B8', // прототип #79B3A6 (accent), было #82BDAF; s2 на chBg 4.16 → 4.63
          accInk: '#0F1715',
          ok: '#90C7A3', // прототип #83B896, было #8AC09D; s2 на chBg 4.27 → 4.60
          warn: '#D5B86F', // прототип #CFB26A; s2 на chBg 4.32 → 4.61
          err: '#F4A896', // прототип #C98070, было #ECA08F; s2 на chBg 4.22 → 4.60
        },
      },
    ],
  },
};

/**
 * Доля --warn в подложке помехи --warnBg (ADR-079, NF-18), проценты. В кадре 10;
 * в тёмном режиме мелкий текст на метке --s2 поверх такой подложки падает до
 * 4.3:1, поэтому там 6 — наибольшая доля, при которой порог ADR-034 держат все
 * тёмные сочетания (тест контраста).
 */
export const WARN_BG_PERCENT: Record<AppearanceMode, number> = { light: 10, dark: 6 };

/**
 * Доля --accent в лёгкой подложке из акцента --accSoft (K-58, AMBT-557), проценты:
 * свои сообщения чата. 10, а не 12 как у прозрачных подсветок: при 12 мелкий --sub
 * в тёмном режиме падает до 4.4:1 по замеру снимка, запаса над порогом ADR-034 нет.
 * Один процент на оба режима — тест контраста держит порог во всех сочетаниях.
 */
export const ACC_SOFT_PERCENT = 10;
