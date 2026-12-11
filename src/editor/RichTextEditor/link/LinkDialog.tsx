import { Button, Input, Popover, type SheetPresentation } from '@ambt-app/ui-kit/react';
import type { Editor } from '@tiptap/core';
import { type FormEvent, type RefObject, useId, useMemo, useState } from 'react';
import { resolveRichTextLinkError, richTextClassNames } from '../../../core/RichText';
import type { RichTextLabels } from '../model/types';

export interface LinkDialogProps {
  editor: Editor;
  /** Невидимый узел на месте выделения: от него встаёт панель. */
  anchor: HTMLElement | null;
  /** Адрес ссылки под выделением — правка существующей (WK-12.18); `null` — новая. */
  current: string | null;
  labels: RichTextLabels;
  presentation: SheetPresentation;
  sheet: boolean;
  onClose: () => void;
}

/**
 * Окно ссылки (K-23, WK-12.17…12.22; ADR-067, вопрос 11): Popover кита с полем
 * «Адрес» под выделенным текстом, на 375 — лист снизу (ADR-058). Поля текста
 * нет — ссылкой становится выделение. Адрес — только http(s) до 2048 знаков:
 * иначе рамка --err, текст под полем и погашенная «Применить» (WK-12.19).
 * «Убрать ссылку» снимает ссылку, текст остаётся.
 */
export const LinkDialog = ({
  editor,
  anchor,
  current,
  labels,
  presentation,
  sheet,
  onClose,
}: LinkDialogProps) => {
  const [value, setValue] = useState(current ?? '');
  const fieldId = useId();
  // У `Input` кита нет `ref`: поповеру — ссылка, которая находит поле по id.
  const field = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return document.getElementById(fieldId);
      },
    }),
    [fieldId],
  );
  const error = resolveRichTextLinkError(value);
  const message =
    error === 'scheme'
      ? labels.linkErrorScheme
      : error === 'length'
        ? labels.linkErrorLength
        : error === 'invisible'
          ? labels.linkErrorInvisible
          : undefined;

  const close = (): void => {
    onClose();
    editor.commands.focus();
  };

  const apply = (event?: FormEvent): void => {
    event?.preventDefault();
    if (error !== null) {
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: value.trim() }).run();
    onClose();
  };

  const remove = (): void => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    onClose();
  };

  const size = sheet ? 'large' : 'compact';

  return (
    <Popover
      open={anchor !== null}
      anchor={anchor}
      width={320}
      label={labels.link}
      presentation={presentation}
      closeLabel={labels.close}
      expandLabel={labels.expand}
      collapseLabel={labels.collapse}
      initialFocus={field}
      onClose={close}
    >
      <form className={richTextClassNames.link} onSubmit={apply} noValidate>
        <Input
          id={fieldId}
          label={labels.linkAddress}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://"
          value={value}
          error={message}
          onChange={(event) => setValue(event.target.value)}
        />
        <div className={richTextClassNames.linkActions}>
          {current !== null ? (
            <Button type="button" variant="secondary" size={size} onClick={remove}>
              {labels.linkRemove}
            </Button>
          ) : null}
          <Button type="submit" variant="primary" size={size} disabled={error !== null}>
            {labels.linkApply}
          </Button>
        </div>
      </form>
    </Popover>
  );
};
