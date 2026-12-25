import { ReactionAddIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  COMMENT_REACTION_CODES,
  COMMENT_REACTION_EMOJI,
  COMMENT_REACTIONS_COLUMNS,
  type CommentReactionChip,
  type CommentReactionCode,
  commentReactionsClassNames as cn,
  isKeyboardFocus,
  needsCommentReactionPeople,
  resolveCommentReactionChips,
  resolveCommentReactionsLabels,
  resolveReactionGridTarget,
} from '../../core';
import { Button } from '../Button';
import { Popover } from '../Popover';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { Tooltip } from '../Tooltip';
import {
  REACTION_ADD_ATTR,
  requestReactionRefocus,
  takeReactionRefocus,
} from './lib/reactionRefocus';
import type { CommentReactionPeopleSource, CommentReactionsProps } from './model/types';

/** Свёрнутый лист — первый смысловой ряд и «+N» (NF-22.3). */
const SHEET_FIRST_ROW = COMMENT_REACTION_CODES.slice(0, COMMENT_REACTIONS_COLUMNS);
const SHEET_HIDDEN = COMMENT_REACTION_CODES.length - SHEET_FIRST_ROW.length;
/**
 * Ширина панели: 6 клеток 30 через 2 (190) и поля 4 — 198 по кадру, плюс рамка
 * --bw с двух сторон (до 2 у «Верстака»): панель `border-box`.
 */
const PANEL_WIDTH = 202;

/**
 * Реакции на комментарий (ADR-083; кадры NF-22.1…22.12): ряд чипов «эмодзи ·
 * число» под текстом и «Добавить реакцию» в конце ряда; реакций нет — одна кнопка
 * без рамки (её место — строка действий `Comment`, `reactionsInActions`). Чат
 * рисует её квадратом с рамкой — `addAppearance="button"` (AMBT-700, CH-6.4.1).
 *
 * Чип — кнопка с `aria-pressed` (своя реакция нажата); щелчок ставит или снимает
 * свою. Подсказка «кто» — при наведении и фокусе (`Tooltip`), на таче её нет.
 *
 * «Кто» может подгружаться по требованию (`onPeopleRequest`): запрос уходит при
 * наведении и фокусе с клавиатуры на чип и при открытии листа (и пока он открыт, при
 * новом неполном чипе), пока имён меньше, чем людей. Только чтение с `whoOnTap` на
 * узкой ширине открывает чипом лист «кто» без сетки (CH-6.6.2).
 *
 * Меню — восемнадцать эмодзи сеткой 6×3 без видимых подписей (имя и `title`),
 * ряд — смысловая группа; клетки — `menuitemcheckbox`, выбранные нажаты, стрелки
 * ходят по сетке, выбор закрывает меню. Уже 768 — лист снизу (ADR-058): первый
 * ряд и «+12», нажатая «+12» раскрывает все восемнадцать; под сеткой — «кто» под
 * каждой стоящей реакцией. Поверхность — `Popover` кита: `Menu` (ADR-035) держит
 * список со стрелками ↑↓, а не сетку и не «кто» под ней.
 */
export const CommentReactions: FC<CommentReactionsProps> = ({
  reactions,
  onToggle,
  onPeopleRequest,
  onSheetOpenChange,
  whoOnTap = false,
  addAppearance = 'bare',
  refocusScopeRef,
  labels: labelsInput,
  presentation = 'auto',
  className,
  ...rest
}) => {
  const labels = useMemo(() => resolveCommentReactionsLabels(labelsInput), [labelsInput]);
  const chips = resolveCommentReactionChips(reactions);
  const readOnly = onToggle === undefined;
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  /** Лист открыт чипом только чтения: одни «кто», без сетки меню. */
  const [whoOnly, setWhoOnly] = useState(false);
  const resolved = useSheetPresentation(presentation);
  const isSheet = resolved === 'sheet';
  const open = anchor !== null;
  /** Только чтение: чип на узкой ширине открывает лист «кто» (CH-6.6.2). */
  const whoTap = readOnly && whoOnTap && isSheet;
  const [expanded, setExpanded] = useState(false);
  const cellsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const firstCellRef = useRef<HTMLButtonElement | null>(null);
  const [active, setActive] = useState(0);
  /** Внешний узел ряда: группа чипов или одна кнопка, когда реакций нет. */
  const rootRef = useRef<HTMLElement | null>(null);
  const addRef = useRef<HTMLButtonElement | null>(null);
  // Свой щелчок убрал элемент с фокусом (чип с последней реакцией, кнопку без
  // ряда) — фокус на «Добавить реакцию» этого ряда (ревью #147). Каждую
  // перерисовку: кеш потребителя обновляется и после щелчка.
  useLayoutEffect(() => {
    if (takeReactionRefocus(rootRef.current)) {
      addRef.current?.focus();
    }
  });
  /** Раскрыли «+12» — фокус на первую клетку второго ряда, где стояла «+12». */
  const focusAfterExpand = useRef(false);

  const mine = new Set(chips.filter((chip) => chip.reactedByMe).map((chip) => chip.code));
  const codes: readonly CommentReactionCode[] =
    isSheet && !expanded ? SHEET_FIRST_ROW : COMMENT_REACTION_CODES;
  const showMore = isSheet && !expanded;
  const total = codes.length + (showMore ? 1 : 0);
  const columns = showMore ? total : COMMENT_REACTIONS_COLUMNS;

  useEffect(() => {
    if (!focusAfterExpand.current) {
      return;
    }
    focusAfterExpand.current = false;
    cellsRef.current[COMMENT_REACTIONS_COLUMNS]?.focus();
  });

  /** Просьба об именах: нужны чипу и запрос ещё не идёт (повторы гасит `peopleLoading`). */
  const requestPeople = (chip: CommentReactionChip, source: CommentReactionPeopleSource): void => {
    if (onPeopleRequest && needsCommentReactionPeople(chip)) {
      onPeopleRequest(chip.code, source);
    }
  };
  const requestPeopleRef = useRef(requestPeople);
  requestPeopleRef.current = requestPeople;
  /** Чипы, о чьих именах лист уже просил: «код:число». Новая реакция меняет число — запрос уйдёт снова. */
  const sheetAsked = useRef(new Set<string>());
  // Пока лист открыт, «кто» под сеткой нужен всем чипам сразу, а наведения на таче нет.
  // Эффект идёт и при смене `reactions` (новый чип, новое число); ответ без имён
  // тот же запрос не повторяет — иначе сбой гнал бы цикл «запрос → ответ → запрос».
  useEffect(() => {
    if (!open || !isSheet) {
      sheetAsked.current.clear();
      return;
    }
    for (const chip of resolveCommentReactionChips(reactions)) {
      const key = `${chip.code}:${chip.count}`;
      if (!sheetAsked.current.has(key) && needsCommentReactionPeople(chip)) {
        sheetAsked.current.add(key);
        requestPeopleRef.current(chip, 'sheet');
      }
    }
  }, [open, isSheet, reactions]);

  const close = (): void => {
    setAnchor(null);
    setExpanded(false);
    setWhoOnly(false);
    setActive(0);
  };

  // Лист «кто», открытый чипом, не переживает широкую ширину (поворот, окно): закрываем
  // по-настоящему, иначе он открылся бы сам, когда ширина вернулась.
  useEffect(() => {
    if (whoOnly && !isSheet) {
      // Фокус на чип возвращает `Popover`, когда `anchor` снят.
      setAnchor(null);
      setWhoOnly(false);
    }
  }, [whoOnly, isSheet]);

  // Лист с «кто» виден: открыт и узкая ширина. Сообщаем о смене, в том числе о сбросе по ширине.
  const whoVisible = open && isSheet;
  const sheetOpenRef = useRef(onSheetOpenChange);
  sheetOpenRef.current = onSheetOpenChange;
  const sheetWasOpen = useRef(false);
  useEffect(() => {
    if (sheetWasOpen.current !== whoVisible) {
      sheetWasOpen.current = whoVisible;
      sheetOpenRef.current?.(whoVisible);
    }
  }, [whoVisible]);
  useEffect(
    () => () => {
      if (sheetWasOpen.current) {
        sheetWasOpen.current = false;
        sheetOpenRef.current?.(false);
      }
    },
    [],
  );

  const openWho = (event: MouseEvent<HTMLButtonElement>): void => {
    if (open) {
      close();
      return;
    }
    setWhoOnly(true);
    setAnchor(event.currentTarget);
  };

  const openPicker = (event: MouseEvent<HTMLButtonElement>): void => {
    if (open) {
      close();
      return;
    }
    setExpanded(false);
    setActive(0);
    setAnchor(event.currentTarget);
  };

  const toggle = (code: CommentReactionCode, reacted: boolean): void => {
    requestReactionRefocus(rootRef.current, refocusScopeRef?.current);
    onToggle?.(code, reacted);
  };

  const pick = (code: CommentReactionCode): void => {
    toggle(code, !mine.has(code));
    close();
  };

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const target = resolveReactionGridTarget(active, event.key, total, columns);
    if (target === null) {
      return;
    }
    event.preventDefault();
    setActive(target);
    cellsRef.current[target]?.focus();
  };

  const addAsButton = chips.length === 0 && addAppearance === 'button';
  const addButton = readOnly ? null : addAsButton ? (
    // Реакций нет, вид «кнопка» (AMBT-700): квадрат кита, как кнопки треда и «⋯»; атрибуты и
    // класс потребителя — на нём, он же корень для возврата фокуса.
    <Button
      {...rest}
      ref={(node) => {
        addRef.current = node;
        rootRef.current = node;
      }}
      variant="secondary"
      size="small"
      iconOnly
      iconSize={15}
      icon={<ReactionAddIcon aria-hidden="true" />}
      {...{ [REACTION_ADD_ATTR]: '' }}
      className={className}
      aria-label={labels.add}
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={openPicker}
    />
  ) : (
    <button
      {...(chips.length === 0 ? rest : {})}
      ref={(node) => {
        addRef.current = node;
        if (chips.length === 0) {
          rootRef.current = node;
        }
      }}
      type="button"
      className={[cn.add, chips.length === 0 && cn.addBare, chips.length === 0 && className]
        .filter(Boolean)
        .join(' ')}
      aria-label={labels.add}
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={openPicker}
    >
      <ReactionAddIcon width={16} height={16} aria-hidden="true" />
    </button>
  );

  const renderChip = (chip: CommentReactionChip) => {
    const label = labels.reactions[chip.code];
    const people = chip.people ?? [];
    const whoText = people.length > 0 ? labels.who(people, chip.count) : '';
    const tip = chip.peopleLoading && people.length === 0 ? labels.loading : whoText;
    const button = (
      <button
        key={chip.code}
        type="button"
        className={[cn.chip, chip.reactedByMe && cn.chipPressed, readOnly && cn.chipDisabled]
          .filter(Boolean)
          .join(' ')}
        // Чип-кнопка диалога не переключатель: «своя» уже в имени, а нажатый вид — класс.
        aria-pressed={whoTap ? undefined : chip.reactedByMe}
        aria-disabled={(readOnly && !whoTap) || undefined}
        aria-haspopup={whoTap ? 'dialog' : undefined}
        aria-expanded={whoTap ? open && whoOnly : undefined}
        aria-label={labels.chip(label, chip.count, chip.reactedByMe)}
        onClick={
          whoTap ? openWho : readOnly ? undefined : () => toggle(chip.code, !chip.reactedByMe)
        }
        onPointerEnter={
          onPeopleRequest
            ? (event) => {
                if (event.pointerType !== 'touch') {
                  requestPeople(chip, 'tooltip');
                }
              }
            : undefined
        }
        onFocus={
          onPeopleRequest
            ? (event) => {
                // Касание тоже даёт кнопке фокус (Chrome на Android, Windows с тачем),
                // а подсказки на таче нет: просим имена, только если фокус с клавиатуры.
                if (isKeyboardFocus(event.currentTarget)) {
                  requestPeople(chip, 'tooltip');
                }
              }
            : undefined
        }
      >
        <span className={cn.emoji} aria-hidden="true">
          {chip.emoji}
        </span>
        <span className={cn.count} aria-hidden="true">
          {chip.count}
        </span>
      </button>
    );
    // С подгрузкой обёртка стоит всегда: иначе чип пересоздался бы, когда имена
    // пришли, и фокус, с которого их запросили, потерялся бы. Пустую подсказку
    // стили не рисуют.
    return people.length > 0 || onPeopleRequest ? (
      <Tooltip key={chip.code} content={tip}>
        {button}
      </Tooltip>
    ) : (
      button
    );
  };

  const picker =
    readOnly && !whoTap ? null : (
      <Popover
        open={open}
        anchor={anchor}
        width={PANEL_WIDTH}
        label={whoOnly ? labels.whoDialog : labels.add}
        presentation={resolved}
        closeLabel={labels.close}
        expandLabel={labels.expand}
        collapseLabel={labels.collapse}
        initialFocus={firstCellRef}
        className={[cn.picker, isSheet && cn.pickerSheet].filter(Boolean).join(' ')}
        onClose={close}
      >
        {whoOnly ? null : (
          <div
            role="menu"
            aria-label={labels.add}
            className={[cn.grid, showMore && cn.gridCollapsed].filter(Boolean).join(' ')}
            onKeyDown={onGridKeyDown}
          >
            {codes.map((code, index) => (
              <button
                key={code}
                ref={(node) => {
                  cellsRef.current[index] = node;
                  if (index === 0) {
                    firstCellRef.current = node;
                  }
                }}
                type="button"
                role="menuitemcheckbox"
                aria-checked={mine.has(code)}
                aria-label={labels.reactions[code]}
                title={isSheet ? undefined : labels.reactions[code]}
                tabIndex={index === active ? 0 : -1}
                className={cn.cell}
                onFocus={() => setActive(index)}
                onClick={() => pick(code)}
              >
                {COMMENT_REACTION_EMOJI[code]}
              </button>
            ))}
            {showMore ? (
              <button
                ref={(node) => {
                  cellsRef.current[codes.length] = node;
                }}
                type="button"
                role="menuitem"
                aria-expanded={false}
                aria-label={labels.more(SHEET_HIDDEN)}
                tabIndex={active === codes.length ? 0 : -1}
                className={[cn.cell, cn.cellMore].join(' ')}
                onFocus={() => setActive(codes.length)}
                onClick={() => {
                  focusAfterExpand.current = true;
                  setActive(COMMENT_REACTIONS_COLUMNS);
                  setExpanded(true);
                }}
              >
                +{SHEET_HIDDEN}
              </button>
            ) : null}
          </div>
        )}
        {isSheet && chips.length > 0 ? (
          <div className={[cn.who, whoOnly && cn.whoOnly].filter(Boolean).join(' ')}>
            {chips.map((chip) => {
              const label = labels.reactions[chip.code];
              const people = chip.people ?? [];
              const names = people.length > 0 ? labels.whoAll(people, chip.count) : '';
              const waiting = chip.peopleLoading === true && people.length < chip.count;
              return (
                <section
                  key={chip.code}
                  className={cn.whoGroup}
                  aria-busy={waiting || undefined}
                  aria-label={`${label}, ${chip.count}${names ? `: ${names}` : ''}${
                    waiting ? `, ${labels.loading}` : ''
                  }`}
                >
                  <div className={cn.whoHead} aria-hidden="true">
                    <span className={cn.whoEmoji}>{chip.emoji}</span>
                    <span className={cn.whoLabel}>{label}</span>
                    <span className={cn.whoCount}>{chip.count}</span>
                  </div>
                  {names ? (
                    <span className={cn.whoNames} aria-hidden="true">
                      {names}
                      {waiting ? ` ${labels.loading}` : ''}
                    </span>
                  ) : waiting ? (
                    <span className={cn.whoNames} aria-hidden="true">
                      {labels.loading}
                    </span>
                  ) : null}
                </section>
              );
            })}
          </div>
        ) : null}
      </Popover>
    );

  if (chips.length === 0) {
    // Реакций нет: ряда нет — только кнопка (её место — строка действий).
    return addButton ? (
      <>
        {addButton}
        {picker}
      </>
    ) : null;
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: ряд кнопок, а не поля формы — у `fieldset` рамка и `legend`, которых в кадре нет
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
      }}
      role="group"
      aria-label={labels.group}
      className={[cn.root, className].filter(Boolean).join(' ')}
    >
      {chips.map(renderChip)}
      {addButton}
      {picker}
    </div>
  );
};
