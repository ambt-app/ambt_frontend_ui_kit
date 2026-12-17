import { combineTransactionSteps, Extension, getMarkRange } from '@tiptap/core';
import { closeHistory, isHistoryTransaction } from '@tiptap/pm/history';
import type { NodeType, Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { AddMarkStep, ReplaceStep } from '@tiptap/pm/transform';
import { readEntityLinkTarget } from '../../../core/EntityDrawer';
import { readMessageLinkTarget } from '../../../core/MessageChip';

const entityLinksKey = new PluginKey('richTextEntityLinks');

interface Range {
  from: number;
  to: number;
}

/**
 * Где искать ссылки: вставленное (`uiEvent: paste`) и метка `link`, которую
 * поставил плагин вслед за вводом — автоссылка после пробела или правило
 * вставки. Ссылку из окна «Ссылка» и старые ссылки документа не трогаем:
 * превращение — действие ввода (ADR-074, решение 11, п. 3 и 5).
 */
const inputRanges = (transactions: readonly Transaction[], doc: PMNode): Range[] => {
  const transform = combineTransactionSteps(doc, [...transactions]);
  const ranges: Range[] = [];
  let index = 0;
  for (const tr of transactions) {
    const pasted = tr.getMeta('uiEvent') === 'paste';
    const appended = tr.getMeta('appendedTransaction') !== undefined;
    for (const step of tr.steps) {
      let range: Range | null = null;
      if (pasted && step instanceof ReplaceStep && step.slice.size > 0) {
        range = { from: step.from, to: step.from + step.slice.size };
      } else if (appended && step instanceof AddMarkStep && step.mark.type.name === 'link') {
        range = { from: step.from, to: step.to };
      }
      if (range) {
        const mapping = transform.mapping.slice(index + 1);
        const from = mapping.map(range.from, 1);
        const to = mapping.map(range.to, -1);
        if (from < to) {
          ranges.push({ from, to });
        }
      }
      index += 1;
    }
  }
  return ranges;
};

/**
 * Ссылка своего стенда на задачу, страницу или сообщение чата при вводе становится узлом
 * `taskRef`, `pageRef` или `messageRef` (ADR-074, решение 11; ADR-099, решение 7): метка `link` снимается — иначе
 * канонизация svc-wiki вернула бы узел текстом. Только ссылка без подписи
 * (текст — ровно адрес), вне кода. Превращение — отдельный шаг истории:
 * ⌘/Ctrl+Z сразу после него возвращает ссылку, как её вставили.
 *
 * `origin` читается при каждом вводе; `undefined` — превращения нет.
 */
export const createRichTextEntityLinks = (origin: () => string | undefined) =>
  Extension.create({
    name: 'richTextEntityLinks',

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: entityLinksKey,
          appendTransaction: (transactions, oldState, newState) => {
            const own = origin();
            if (
              !own ||
              !transactions.some((tr) => tr.docChanged) ||
              transactions.some((tr) => isHistoryTransaction(tr) || tr.getMeta(entityLinksKey))
            ) {
              return null;
            }
            const { link } = newState.schema.marks;
            const { taskRef, pageRef, messageRef } = newState.schema.nodes;
            if (!link || !taskRef || !pageRef) {
              return null;
            }
            const { doc } = newState;
            const found = new Map<number, { to: number; node: PMNode }>();
            for (const range of inputRanges(transactions, oldState.doc)) {
              doc.nodesBetween(range.from, range.to, (node, pos, parent) => {
                if (parent?.type.spec.code) {
                  return false;
                }
                const mark = node.isText ? link.isInSet(node.marks) : undefined;
                if (!mark) {
                  return true;
                }
                const run = getMarkRange(doc.resolve(pos), link, mark.attrs);
                if (!run || found.has(run.from)) {
                  return false;
                }
                // Только текст под одной ссылкой, без кода и узлов внутри.
                let plain = true;
                doc.nodesBetween(run.from, run.to, (child) => {
                  if (
                    child.isInline &&
                    (!child.isText || child.marks.some((m) => m.type.name === 'code'))
                  ) {
                    plain = false;
                  }
                });
                const href = mark.attrs.href;
                if (
                  !plain ||
                  typeof href !== 'string' ||
                  doc.textBetween(run.from, run.to) !== href
                ) {
                  return false;
                }
                const target = readEntityLinkTarget(href, own);
                const message = target || !messageRef ? null : readMessageLinkTarget(href, own);
                if (!target && !message) {
                  return false;
                }
                const marks = link.removeFromSet(node.marks);
                found.set(run.from, {
                  to: run.to,
                  node: target
                    ? target.kind === 'task'
                      ? taskRef.create({ key: target.ref }, null, marks)
                      : pageRef.create({ number: target.ref }, null, marks)
                    : (messageRef as NodeType).create({ id: message?.messageId }, null, marks),
                });
                return false;
              });
            }
            if (found.size === 0) {
              return null;
            }
            const tr = newState.tr;
            // С конца — позиции раньше не сдвигаются.
            for (const [from, { to, node }] of [...found].sort(([a], [b]) => b - a)) {
              tr.replaceWith(from, to, node);
            }
            tr.setMeta(entityLinksKey, true);
            return closeHistory(tr);
          },
        }),
      ];
    },
  });
