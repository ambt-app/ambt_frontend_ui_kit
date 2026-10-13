import { createContext, useContext } from 'react';
import type { RichTextEditorProps, RichTextLabels } from './model/types';

/** Умолчания подписей — английские: свои потребитель передаёт из i18n. */
export const RICH_TEXT_DEFAULT_LABELS: RichTextLabels = {
  formerPerson: 'Former member',
  imageWidth: 'Image width',
  imageWidthFull: 'Full width',
  imageWidthSmall: 'Smaller',
  imageCaption: 'Caption — optional',
  imageMissing: 'The image was deleted',
  mentionList: 'Mention',
  mentionEmpty: 'No one found',
  mentionLoading: 'Loading…',
  mentionError: 'Could not load people',
};

/**
 * Колбэки потребителя для NodeView: узлы рисуются порталами внутри
 * `EditorContent`, и контекст до них доходит. Кит в API не ходит — имена,
 * сводки задач и адреса картинок приходят отсюда.
 */
export interface RichTextContextValue
  extends Pick<
    RichTextEditorProps,
    'resolvePerson' | 'resolveTask' | 'resolveImage' | 'onOpenImage'
  > {
  labels: RichTextLabels;
}

export const RichTextContext = createContext<RichTextContextValue>({
  labels: RICH_TEXT_DEFAULT_LABELS,
});

export const useRichTextContext = (): RichTextContextValue => useContext(RichTextContext);
