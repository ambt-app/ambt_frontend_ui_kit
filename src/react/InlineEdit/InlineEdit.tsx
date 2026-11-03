import { PencilIcon } from '@ambt-app/icons/react';
import {
  type ChangeEvent,
  type FC,
  type KeyboardEvent,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from 'react';
import {
  fitInlineEditField,
  inlineEditClassNames,
  inlineEditScrollContainer,
  isInlineEditOuterEscape,
  resolveInlineEditCommitValue,
  resolveInlineEditKey,
  resolveInlineEditView,
} from '../../core';
import type { InlineEditProps } from './model/types';

type Field = HTMLInputElement | HTMLTextAreaElement;

/**
 * Правка на месте (прототип :1095–:1107): текст в покое ↔ поле той же геометрии.
 *
 * Управляемый целиком: черновик — `value` / `onChange`, режим — `editing` /
 * `onEditingChange`. На сервер компонент ничего не отправляет: фиксация лишь
 * закрывает поле, запись — дело потребителя (в карточке задачи — «Сохранить»).
 */
export const InlineEdit: FC<InlineEditProps> = ({
  value,
  onChange,
  editing,
  onEditingChange,
  variant = 'title',
  multiline = false,
  placeholder,
  fieldLabel,
  emptyText,
  hint,
  required = false,
  editLabel,
  readOnly = false,
  error,
  autoGrow = false,
  renderValue,
  label,
  editButtonText = 'Edit',
  editButtonLabel,
  fieldRef: fieldRefProp,
  className,
  ...rest
}) => {
  const hasError = Boolean(error);
  const view = resolveInlineEditView({
    variant,
    multiline,
    value,
    emptyText,
    placeholder,
    editLabel,
    hasError,
    autoGrow,
    className,
  });
  const descriptionId = useId();
  const hintId = useId();
  const errorId = useId();
  const grows = autoGrow && multiline;
  // Архив — только чтение: `editing` без права на правку ничего не открывает.
  const isEditing = editing && !readOnly;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<Field | null>(null);
  // Одна стабильная ref-функция на оба поля: объект-ref с объединённым типом
  // не подходит ни `input`, ни `textarea`.
  /** Свежий `fieldRef` потребителя: в зависимостях он пересоздавал бы колбэк. */
  const fieldRefPropRef = useRef(fieldRefProp);
  fieldRefPropRef.current = fieldRefProp;
  const attachField = useCallback((node: Field | null) => {
    fieldRef.current = node;
    assignRef(fieldRefPropRef.current, node);
  }, []);
  const rich = renderValue !== undefined;
  /** Строка подписи с «Изменить» (K-45): у оформленного покоя. */
  const head = (withButton: boolean) =>
    rich && (label || withButton) ? (
      <div className={inlineEditClassNames.head}>
        {label ? <span className={inlineEditClassNames.label}>{label}</span> : null}
        {withButton ? (
          <button
            ref={triggerRef}
            type="button"
            className={inlineEditClassNames.editButton}
            aria-label={editButtonLabel ?? (label ? `${editButtonText}: ${label}` : undefined)}
            onClick={() => onEditingChange(true)}
          >
            <span className={inlineEditClassNames.editIcon} aria-hidden="true">
              <PencilIcon width={13} height={13} />
            </span>
            {editButtonText}
          </button>
        ) : null}
      </div>
    ) : null;
  const richBody = rich ? (
    <div className={inlineEditClassNames.rich}>
      {view.isEmpty ? view.displayText : renderValue(value)}
    </div>
  ) : null;

  /** Свежее значение для эффекта входа: в зависимостях оно перезапускало бы вход на каждый ввод. */
  const valueRef = useRef(value);
  valueRef.current = value;
  /** Значение на входе в правку (прототип :2678–2679, `tkEditOrig`) — к нему откатывает Esc. */
  const snapshotRef = useRef(value);
  /**
   * Правка уже покинута. Поле снимают с документа, пока оно в фокусе, и часть
   * браузеров отдаёт на это `blur`: без флага он зафиксировал бы правку второй
   * раз — а после Esc вернул бы в черновик только что отменённое.
   */
  const leftRef = useRef(false);
  /** Выход был с клавиатуры: фокус вернётся на кнопку покоя. */
  const restoreFocusRef = useRef(false);

  useEffect(() => {
    if (!isEditing) {
      // Только после Enter, Mod+Enter и Esc. После ухода фокуса он уже там,
      // куда щёлкнули (плашка, поповер), и перехватывать его нельзя.
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        triggerRef.current?.focus();
      }
      return;
    }
    snapshotRef.current = valueRef.current;
    leftRef.current = false;
    restoreFocusRef.current = false;
    // Фокус и каретка в конец (прототип :2066).
    const field = fieldRef.current;
    if (field && document.activeElement !== field) {
      field.focus();
      const end = field.value.length;
      field.setSelectionRange(end, end);
    }
  }, [isEditing]);

  // Растущее поле: высота по тексту после каждого коммита (значение, ошибка
  // под полем меняет место для него) и на смене размеров тела шторки —
  // экранная клавиатура, поворот, другая ширина.
  // biome-ignore lint/correctness/useExhaustiveDependencies: значение и ошибка в теле не читаются, но меняют высоту
  useLayoutEffect(() => {
    if (isEditing && grows) {
      fitInlineEditField(fieldRef.current as HTMLTextAreaElement | null);
    }
  }, [isEditing, grows, value, hasError, hint]);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!isEditing || !grows || !(field instanceof HTMLTextAreaElement)) {
      return;
    }
    const container = inlineEditScrollContainer(field);
    if (!container || typeof ResizeObserver !== 'function') {
      return;
    }
    // Только тело шторки: поле, наблюдаемое само, меняло бы размер внутри своего
    // же отклика. Ширину поля и так задаёт тело.
    const observer = new ResizeObserver(() => fitInlineEditField(field));
    observer.observe(container);
    return () => observer.disconnect();
  }, [isEditing, grows]);

  const leave = (next: string): void => {
    leftRef.current = true;
    if (next !== value) {
      onChange(next);
    }
    onEditingChange(false);
  };

  // С ошибкой поле не закрывается уходом фокуса (ниже), и Esc вне поля —
  // после щелчка по ошибке или подсказке — обязан откатить правку, как обещает
  // подсказка, а не закрыть шторку вокруг с черновиком сверх предела. Фаза
  // захвата: раньше слушателя шторки на документе. Нажатие в самом поле
  // разбирает поле.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `leave` читает свежие `value` и обработчики
  useEffect(() => {
    if (!isEditing || !hasError) {
      return;
    }
    const onDocumentKeyDown = (event: globalThis.KeyboardEvent): void => {
      const field = fieldRef.current;
      const root = field?.parentElement;
      if (
        !field ||
        !root ||
        !isInlineEditOuterEscape({
          key: event.key,
          defaultPrevented: event.defaultPrevented,
          isComposing: event.isComposing,
          keyCode: event.keyCode,
          target: event.target,
          root,
          field,
        })
      ) {
        return;
      }
      event.preventDefault();
      restoreFocusRef.current = true;
      leave(snapshotRef.current);
    };
    document.addEventListener('keydown', onDocumentKeyDown, true);
    return () => document.removeEventListener('keydown', onDocumentKeyDown, true);
  }, [isEditing, hasError, value, onChange, onEditingChange]);

  const commitValue = (): string =>
    resolveInlineEditCommitValue({ value, snapshot: snapshotRef.current, required });

  // Уход фокуса фиксирует правку (прототип :2682). С ошибкой — нет: закрытое
  // поле спрятало бы и ошибку, а погашенное «Сохранить» осталось бы без причины.
  const onBlur = (): void => {
    if (!leftRef.current && !hasError) {
      leave(commitValue());
    }
  };

  const onKeyDown = (event: KeyboardEvent<Field>): void => {
    const action = resolveInlineEditKey({
      key: event.key,
      multiline,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey,
      isComposing: event.nativeEvent.isComposing,
      keyCode: event.keyCode,
    });
    if (action === 'none') {
      return;
    }
    if (action === 'commit' && hasError) {
      // Фиксация заблокирована (K-33): нажатие наше, но поле остаётся открытым —
      // Enter не отправит форму и не вставит перенос.
      event.preventDefault();
      return;
    }
    // Обработанное нажатие — наше. Enter не вставит перенос и не отправит
    // форму, а Esc не закроет шторку: она пропускает Esc с `defaultPrevented`
    // (коммит 1674fde). `stopPropagation` не нужен — он заглушил бы и прочих
    // слушателей документа.
    event.preventDefault();
    restoreFocusRef.current = true;
    leave(action === 'commit' ? commitValue() : snapshotRef.current);
  };

  if (readOnly) {
    return (
      <div {...rest} className={view.rootClassName}>
        {rich ? (
          <>
            {head(false)}
            {richBody}
          </>
        ) : (
          <div className={view.textClassName}>{view.displayText}</div>
        )}
      </div>
    );
  }

  if (isEditing) {
    const fieldProps = {
      ref: attachField,
      className: view.fieldClassName,
      value,
      placeholder,
      'aria-label': fieldLabel,
      'aria-invalid': hasError || undefined,
      // Порядок id — порядок чтения на экране: ошибка, подсказка.
      'aria-describedby':
        [hasError ? errorId : undefined, hint ? hintId : undefined].filter(Boolean).join(' ') ||
        undefined,
      onChange: (event: ChangeEvent<Field>) => onChange(event.target.value),
      onBlur,
      onKeyDown,
    };

    return (
      <div {...rest} className={view.rootClassName}>
        {head(false)}
        {multiline ? <textarea {...fieldProps} rows={4} /> : <input {...fieldProps} type="text" />}
        {hasError ? (
          <div id={errorId} className={view.errorClassName} role="alert">
            {error}
          </div>
        ) : null}
        {hint ? (
          <div id={hintId} className={view.hintClassName}>
            {hint}
          </div>
        ) : null}
      </div>
    );
  }

  if (rich) {
    return (
      <div {...rest} className={view.rootClassName}>
        {head(true)}
        {richBody}
      </div>
    );
  }

  return (
    <div {...rest} className={view.rootClassName}>
      <button
        ref={triggerRef}
        type="button"
        className={view.triggerClassName}
        title={editLabel}
        aria-describedby={view.describeTrigger ? descriptionId : undefined}
        onClick={() => onEditingChange(true)}
      >
        {view.displayText}
      </button>
      {/* Скрытый узел читается описанием: `aria-describedby` берёт текст и у `hidden`. */}
      {view.describeTrigger ? (
        <span id={descriptionId} hidden>
          {editLabel}
        </span>
      ) : null}
    </div>
  );
};

/** Записать узел в `ref` потребителя: колбэк или объект. */
const assignRef = <T,>(ref: Ref<T> | undefined, node: T | null): void => {
  if (typeof ref === 'function') {
    ref(node);
  } else if (ref) {
    (ref as { current: T | null }).current = node;
  }
};
