import { copyFieldClassNames } from './classNames';
import type { CopyFieldView, CopyFieldViewInput } from './model/types';

/**
 * Поле с копированием (K-34; NF-13.13…13.19): значение только для чтения
 * моноширинным и «Копировать» рядом — токен и адрес MCP-сервера в окне «Токен
 * выпущен». «Скопировано» с галочкой --ok держится 2 секунды; буфер
 * недоступен — значение выделено и в фокусе, рамка --accT, строку над полем
 * даёт потребитель. На узком значение переносится, кнопка остаётся рядом.
 */
export const resolveCopyFieldView = ({
  state,
  hasClipboardErrorText = false,
  className,
}: CopyFieldViewInput): CopyFieldView => ({
  rootClassName: [
    copyFieldClassNames.root,
    state === 'failed' ? copyFieldClassNames.failed : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  labelClassName: copyFieldClassNames.label,
  noticeClassName: copyFieldClassNames.notice,
  rowClassName: copyFieldClassNames.row,
  valueClassName: copyFieldClassNames.value,
  buttonClassName: [
    copyFieldClassNames.button,
    state === 'copied' ? copyFieldClassNames.buttonCopied : null,
  ]
    .filter(Boolean)
    .join(' '),
  statusClassName: copyFieldClassNames.status,
  showNotice: state === 'failed' && hasClipboardErrorText,
});
