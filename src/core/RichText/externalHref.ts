/**
 * Адрес внешней ссылки задачи (ADR-080, решения 2 и 6): повтор серверной
 * `doc.ValidExternalHref` из `ambt_proto` строка в строку. Правило структурное и
 * местами строже браузерного `new URL`: кит повторяет правило, а не судит по
 * `new URL`. Общие фикстуры — `src/editor/fixtures/external_href/`, копия
 * `doc/testdata/external_href` целиком (как `tracker`, ADR-078, решение 6).
 *
 * Метка `link` в тексте (`isRichTextLinkHref`) мягче: управляющие символы и хост с
 * портом она не проверяет. Пробелы Unicode и символы формата — проверяет, с
 * AMBT-460 (ADR-078, решение 6, «Обновлено 2026-12-11»).
 */

/** Наибольшая длина адреса — в единицах UTF-16 и в кодовых точках сразу. */
export const EXTERNAL_HREF_MAX = 2048;

/**
 * Почему адрес не годится — те же слова, что `reason` в фикстурах:
 * - `scheme` — не `http://` и не `https://` в начале (строчными), в том числе пусто;
 * - `length` — длиннее 2048 единиц UTF-16;
 * - `control` — управляющий символ (`Cc`: `\t`, `\n`…), `U+FFFD` или одиночный суррогат;
 * - `space` — пробел Unicode (`Zs`, в том числе NBSP) или разделитель строки и абзаца;
 * - `format` — невидимый символ формата (`Cf`: bidi, нулевой ширины, BOM…);
 * - `host` — пустой или негодный хост (запрещённые знаки, IPv4 и IPv6, которых не примет браузер);
 * - `port` — порт не число 0..65535, лишнее «:порт» или мусор после `]`.
 */
export type ExternalHrefError =
  | 'scheme'
  | 'length'
  | 'control'
  | 'space'
  | 'format'
  | 'host'
  | 'port';

const SCHEME = /^https?:\/\//;
// Как `isLine` и `utf8.RuneError` у Go: управляющий символ, U+FFFD (одиночный
// суррогат на проводе станет им же) и сам одиночный суррогат.
const CONTROL = /[\p{Cc}\p{Cs}\uFFFD]/u;
const SPACE = /[\p{Zs}\p{Zl}\p{Zp}]/u;
const FORMAT = /\p{Cf}/u;
const WHITE_SPACE = /^\p{White_Space}$/u;

/**
 * Обрезка по краям, как `strings.TrimSpace` на сервере: в фикстурах адрес уже
 * обрезан, и проверять надо обрезанный. Свойство White_Space, а не `String#trim`:
 * тот снимает U+FEFF и оставляет U+0085. Циклом, а не регуляркой с `\s+$`: та
 * откатывается с каждого внутреннего пробела, и вставка длинного текста в поле
 * подвешивала бы поток (символы White_Space все в BMP — хватает единиц UTF-16).
 */
export const trimExternalHref = (value: string): string => {
  let start = 0;
  let end = value.length;
  while (start < end && WHITE_SPACE.test(value.charAt(start))) {
    start++;
  }
  while (end > start && WHITE_SPACE.test(value.charAt(end - 1))) {
    end--;
  }
  return value.slice(start, end);
};

/**
 * Что не так с адресом внешней ссылки, `null` — годен. Адрес не обрезается и не
 * нормализуется: обрезку делает вызывающий (`trimExternalHref`).
 */
export const resolveExternalHrefError = (href: string): ExternalHrefError | null => {
  if (!SCHEME.test(href)) {
    return 'scheme';
  }
  // Кодовых точек не больше, чем единиц UTF-16: одной длины хватает на оба предела.
  if (href.length > EXTERNAL_HREF_MAX) {
    return 'length';
  }
  if (CONTROL.test(href)) {
    return 'control';
  }
  if (SPACE.test(href)) {
    return 'space';
  }
  if (FORMAT.test(href)) {
    return 'format';
  }
  // authority — от «://» до первого из «/ ? # \» (у WHATWG «\» в http(s) —
  // разделитель пути), userinfo — до последнего «@».
  const rest = href.slice(href.indexOf('://') + 3);
  const end = rest.search(/[/?#\\]/);
  let authority = end >= 0 ? rest.slice(0, end) : rest;
  authority = authority.slice(authority.lastIndexOf('@') + 1);
  return authority === '' ? 'host' : hostPortError(authority);
};

/** Годен ли адрес внешней ссылки — `resolveExternalHrefError(href) === null`. */
export const isExternalHref = (href: string): boolean => resolveExternalHrefError(href) === null;

/**
 * «хост[:порт]»: IPv6 в квадратных скобках или имя без двоеточий, затем не
 * больше одного «:порт». Сначала хост, потом порт: у `https://:::` пустой хост.
 */
const hostPortError = (hostport: string): ExternalHrefError | null => {
  let port: string | null = null;
  if (hostport.startsWith('[')) {
    const close = hostport.indexOf(']');
    if (close < 0 || !isIPv6(hostport.slice(1, close))) {
      return 'host';
    }
    const tail = hostport.slice(close + 1);
    if (tail !== '') {
      if (!tail.startsWith(':')) {
        return 'port';
      }
      port = tail.slice(1);
    }
  } else {
    const colon = hostport.indexOf(':');
    const host = colon >= 0 ? hostport.slice(0, colon) : hostport;
    if (!isDomainHost(host)) {
      return 'host';
    }
    if (colon >= 0) {
      port = hostport.slice(colon + 1);
    }
  }
  return port === null || isPort(port) ? null : 'port';
};

const DECIMAL = /^[0-9]*$/;
const HEX = /^[0-9a-fA-F]*$/;
const OCTAL = /^[0-7]*$/;
const HEX_PREFIX = /^0[xX]/;

/** Порт, как его читает WHATWG URL: пусто или цифры ASCII со значением 0..65535. */
const isPort = (port: string): boolean => {
  if (!DECIMAL.test(port)) {
    return false;
  }
  const digits = port.replace(/^0+/, '');
  return digits.length <= 5 && (digits === '' || Number(digits) <= 65535);
};

/**
 * Запрещённые знаки имени хоста WHATWG, которые ещё могут остаться после выреза
 * authority; «%» — тоже отказ: браузер декодирует его в имени, правило — нет.
 */
const FORBIDDEN_DOMAIN = /[<>^|%[\]]/;

/**
 * Имя хоста: не пусто, без запрещённых знаков, и если последняя метка — число
 * (WHATWG «ends in a number»), то всё имя — IPv4, который примет браузер.
 */
const isDomainHost = (host: string): boolean => {
  if (host === '' || FORBIDDEN_DOMAIN.test(host)) {
    return false;
  }
  const labels = host.split('.');
  if (labels.length > 1 && labels[labels.length - 1] === '') {
    labels.pop();
  }
  const last = labels[labels.length - 1] ?? '';
  return last === '' || !endsInNumber(last) || isWhatwgIPv4(host);
};

const endsInNumber = (label: string): boolean =>
  DECIMAL.test(label) || (HEX_PREFIX.test(label) && HEX.test(label.slice(2)));

/**
 * Разборщик IPv4 WHATWG: до 4 частей через «.» (одна пустая в конце допустима),
 * десятичных, восьмеричных (ведущий 0) или шестнадцатеричных (0x); все, кроме
 * последней, ≤ 255, последняя меньше 256^(5 − число частей).
 */
const isWhatwgIPv4 = (host: string): boolean => {
  const parts = host.split('.');
  if (parts.length > 1 && parts[parts.length - 1] === '') {
    parts.pop();
  }
  if (parts.length > 4) {
    return false;
  }
  return parts.every((part, index) => {
    const n = ipv4Number(part);
    if (n === null) {
      return false;
    }
    return index < parts.length - 1 ? n <= 255 : n < 2 ** (8 * (5 - parts.length));
  });
};

/** Часть IPv4 по правилам WHATWG; `null` — не число. */
const ipv4Number = (part: string): number | null => {
  if (part === '') {
    return null;
  }
  let radix = 10;
  let digits = part;
  let pattern = DECIMAL;
  if (HEX_PREFIX.test(part)) {
    radix = 16;
    digits = part.slice(2);
    pattern = HEX;
  } else if (part.length >= 2 && part.startsWith('0')) {
    radix = 8;
    digits = part.slice(1);
    pattern = OCTAL;
  }
  if (!pattern.test(digits)) {
    return null;
  }
  digits = digits.replace(/^0+/, '');
  if (digits === '') {
    return 0;
  }
  // 12 знаков — с запасом над 2^32 и ниже 2^53: Number считает точно.
  return digits.length > 12 ? null : Number.parseInt(digits, radix);
};

/**
 * Адрес в скобках — только IPv6 без зоны, как `netip.ParseAddr(s)` и `Is6()` у
 * Go: группы до 4 шестнадцатеричных цифр, одно «::», которое заменяет хотя бы
 * одну группу, и IPv4 в последних 32 битах — строго десятичный, без ведущих нулей.
 */
const isIPv6 = (address: string): boolean => {
  if (address === '' || address.includes('%')) {
    return false;
  }
  // ParseAddr выбирает разборщик по первой точке или двоеточию.
  const first = address.search(/[.:]/);
  if (first < 0 || address[first] !== ':') {
    return false;
  }
  let s = address;
  let ellipsis = -1;
  if (s.startsWith('::')) {
    ellipsis = 0;
    s = s.slice(2);
    if (s === '') {
      return true;
    }
  }
  let bytes = 0;
  while (bytes < 16) {
    const group = /^[0-9a-fA-F]*/.exec(s)?.[0] ?? '';
    if (group === '' || group.length > 4) {
      return false;
    }
    if (s[group.length] === '.') {
      if ((ellipsis < 0 && bytes !== 12) || bytes + 4 > 16 || !isStrictIPv4(s)) {
        return false;
      }
      s = '';
      bytes += 4;
      break;
    }
    bytes += 2;
    s = s.slice(group.length);
    if (s === '') {
      break;
    }
    if (s[0] !== ':' || s.length === 1) {
      return false;
    }
    s = s.slice(1);
    if (s[0] === ':') {
      if (ellipsis >= 0) {
        return false;
      }
      ellipsis = bytes;
      s = s.slice(1);
      if (s === '') {
        break;
      }
    }
  }
  if (s !== '') {
    return false;
  }
  return bytes < 16 ? ellipsis >= 0 : ellipsis < 0;
};

/** IPv4 внутри IPv6 у `netip`: ровно 4 десятичные части 0..255 без ведущих нулей. */
const isStrictIPv4 = (s: string): boolean => {
  const parts = s.split('.');
  return (
    parts.length === 4 &&
    parts.every((part) => /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255)
  );
};
