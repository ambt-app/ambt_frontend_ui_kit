import { OrganizationIcon, SearchIcon } from '@ambt-app/icons/react';
import { type FC, type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  memberPickerClassNames as cls,
  groupMemberCandidates,
  type MemberCandidate,
  memberInitials,
  nextMemberOption,
} from '../../core';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Input } from '../Input';
import { Select } from '../Select';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import type { MemberPickerLabels, MemberPickerProps } from './model/types';

const DEFAULT_LABELS: MemberPickerLabels = {
  add: '+ Member',
  field: 'Add a member',
  placeholder: 'Person or department',
  results: 'Found people and departments',
  departments: 'Departments',
  people: 'People',
  added: 'already added',
  empty: 'Nobody found',
  loading: 'Loading…',
  failed: 'Could not search people and departments',
  retry: 'Retry',
  role: 'Role for the added',
  roleSheetTitle: 'Role for the added',
};

/**
 * Плашка человека или отдела (значок организации). Человек — кит-`Avatar`
 * (AMBT-481): фото по `src`, без него или при ошибке загрузки — инициалы,
 * повторного запроса нет. У ушедшего (`gone`) фото не показывается.
 */
export const MemberBadge: FC<{
  kind: MemberCandidate['kind'];
  name: string;
  initials?: string;
  /** Фотография человека; у отдела не используется. */
  src?: string;
  /**
   * Ступень Avatar: 28 в строке, 24 в выдаче пикера. Сторону и кегль по
   * месту задаёт и `.ambt-member-badge` — проп держит класс Avatar в согласии.
   */
  size?: 24 | 28;
  gone?: boolean;
}> = ({ kind, name, initials, src, size = 28, gone = false }) =>
  kind === 'department' ? (
    <span
      aria-hidden="true"
      className={[cls.badge, cls.badgeDepartment, gone ? cls.badgeGone : null]
        .filter(Boolean)
        .join(' ')}
    >
      <OrganizationIcon />
    </span>
  ) : (
    <Avatar size={size} src={gone ? undefined : src} aria-hidden="true" className={cls.badge}>
      {initials ?? memberInitials(name)}
    </Avatar>
  );

/**
 * Пикер людей и отделов (WK-28.5, NF-31.3; ADR-091, решение 12; ADR-031 —
 * перенесён из ремоута вики). Кнопка «+ Участник» превращается в поле поиска,
 * под ним — выдача справочника организации; с `grouped` — группы «Отделы» и
 * «Люди», с `roles` — выбор роли справа от поля. Уже добавленные видны с
 * пометкой и не выбираются.
 *
 * Поле — `combobox`, выдача — `listbox`: стрелки водят по выбираемым строкам
 * (`aria-activedescendant`), Enter выбирает, Esc закрывает пикер и не уходит
 * наружу (окно вокруг не закрывается). Кит не ходит в API: выдачу, загрузку
 * и сбой даёт потребитель.
 */
export const MemberPicker: FC<MemberPickerProps> = ({
  candidates,
  onQueryChange,
  onPick,
  loading = false,
  error = false,
  onRetry,
  grouped = false,
  roles,
  defaultRole,
  hint,
  open: openProp,
  onOpenChange,
  closeOnPick = true,
  presentation = 'auto',
  labels: labelsProp,
  className,
  ...rest
}) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const sheet = useSheetPresentation(presentation) === 'sheet';
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const [query, setQuery] = useState('');
  const [roleState, setRole] = useState<string | undefined>(undefined);
  // Роли могут прийти позже: пока не выбрано — `defaultRole` или первая.
  const role = roleState ?? defaultRole ?? roles?.[0]?.value;
  const [active, setActive] = useState(-1);
  const listId = useId();
  const optionId = (index: number): string => `${listId}-${index}`;
  /** Обёртка кнопки «+ Участник»: `Button` кита ref не принимает. */
  const addRef = useRef<HTMLDivElement>(null);
  /** Пикер закрыли из себя (Esc, выбор): фокус возвращается на кнопку. */
  const restoreFocus = useRef(false);

  const items = useMemo(() => groupMemberCandidates(candidates, grouped), [candidates, grouped]);
  // Группы для разметки: «Отделы», затем «Люди» — каждая `role="group"` с именем.
  const groups = useMemo(() => {
    const out: { kind: MemberCandidate['kind']; candidates: MemberCandidate[] }[] = [];
    for (const item of items) {
      if (item.type === 'group') {
        out.push({ kind: item.kind, candidates: [] });
      } else {
        out.at(-1)?.candidates.push(item.candidate);
      }
    }
    return out;
  }, [items]);
  // Порядок стрелок — порядок на экране: отделы, затем люди.
  const ordered = useMemo(
    () => items.flatMap((item) => (item.type === 'candidate' ? [item.candidate] : [])),
    [items],
  );

  // Новая выдача — подсветка на первой выбираемой строке (кадр NF-31.3). Ключ —
  // по содержимому: новый массив с теми же строками подсветку не сбрасывает.
  const contentKey = ordered
    .map((candidate) => `${candidate.kind}:${candidate.id}:${candidate.added ? 1 : 0}`)
    .join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: сброс — по содержимому выдачи и открытию
  useEffect(() => {
    setActive(nextMemberOption(ordered, -1, 1));
  }, [contentKey, open]);

  // Активная строка — в видимой области: стрелки двигают `aria-activedescendant`,
  // а длинная выдача иначе уводила бы подсветку за край (ревью kit#153).
  // `nearest` прокручивает ближайший контейнер (окно, шторку, лист) и не
  // двигает ничего, если строка и так видна — наведение мышью не дёргает список.
  // biome-ignore lint/correctness/useExhaustiveDependencies: прокрутка — по смене активной строки
  useEffect(() => {
    if (open && active >= 0) {
      document.getElementById(optionId(active))?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [active, open]);

  /** Запрос уже сброшен в `close`: эффект закрытия не зовёт `onQueryChange` второй раз. */
  const queryReset = useRef(false);

  // Закрыли снаружи (управляемый `open`) — набранное сбрасывается и здесь.
  const wasOpen = useRef(open);
  // biome-ignore lint/correctness/useExhaustiveDependencies: только на смену `open`
  useEffect(() => {
    if (wasOpen.current && !open) {
      setQuery('');
      if (!queryReset.current) {
        onQueryChange?.('');
      }
      if (restoreFocus.current) {
        addRef.current?.querySelector('button')?.focus();
      }
    }
    restoreFocus.current = false;
    queryReset.current = false;
    wasOpen.current = open;
  }, [open]);

  const setOpen = (next: boolean): void => {
    if (openProp === undefined) {
      setOpenState(next);
    }
    onOpenChange?.(next);
  };

  // Сброс запроса — сразу, вместе с закрытием: если потребитель размонтирует
  // пикер по `onOpenChange(false)`, эффект закрытия уже не выполнится, а выдача
  // осталась бы по старому запросу.
  const close = (): void => {
    restoreFocus.current = true;
    queryReset.current = true;
    setQuery('');
    onQueryChange?.('');
    setOpen(false);
  };

  const pick = (candidate: MemberCandidate): void => {
    if (candidate.added) {
      return;
    }
    onPick(candidate, roles ? role : undefined);
    if (closeOnPick) {
      close();
    }
  };

  const rootClassName = [cls.root, sheet ? cls.sheet : null, className].filter(Boolean).join(' ');

  if (!open) {
    return (
      <div {...rest} ref={addRef} className={rootClassName}>
        <Button
          type="button"
          variant="secondary"
          size={sheet ? 'touch' : 'small'}
          className={cls.add}
          onClick={() => setOpen(true)}
        >
          {labels.add}
        </Button>
      </div>
    );
  }

  const renderOption = (candidate: MemberCandidate): ReactNode => {
    const index = ordered.indexOf(candidate);
    return (
      // Выбор — мышью по строке; с клавиатуры — стрелки и Enter в поле.
      // biome-ignore lint/a11y/useKeyWithClickEvents: клавиатура — у поля (combobox)
      <div
        key={`${candidate.kind}-${candidate.id}`}
        id={optionId(index)}
        role="option"
        tabIndex={-1}
        aria-selected={index === active}
        aria-disabled={candidate.added ? true : undefined}
        className={[
          cls.option,
          index === active ? cls.optionActive : null,
          candidate.added ? cls.optionAdded : null,
        ]
          .filter(Boolean)
          .join(' ')}
        onMouseEnter={() => {
          if (!candidate.added) {
            setActive(index);
          }
        }}
        // Фокус остаётся в поле: нажатие по строке его не забирает.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => pick(candidate)}
      >
        <MemberBadge
          kind={candidate.kind}
          name={candidate.name}
          initials={candidate.initials}
          src={candidate.avatarSrc}
          size={24}
        />
        <span className={cls.copy}>
          {candidate.badge ? (
            // Бейдж «Гость» после имени (NF-33.4): в выдаче — словом и на 375.
            <span className={cls.nameLine}>
              <span className={cls.name}>{candidate.name}</span>
              <Badge status="neutral">{candidate.badge}</Badge>
            </span>
          ) : (
            <span className={cls.name}>{candidate.name}</span>
          )}
          {candidate.note ? (
            <span className={candidate.kind === 'user' ? `${cls.note} ${cls.noteMono}` : cls.note}>
              {candidate.note}
            </span>
          ) : null}
        </span>
        {candidate.added ? <span className={cls.added}>{labels.added}</span> : null}
      </div>
    );
  };

  const empty = ordered.length === 0;
  const activeCandidate = ordered[active];

  return (
    // Esc из любой части пикера (выбор роли, «Повторить») закрывает только его:
    // окно вокруг не закрывается. Открытый список роли гасит свой Esc сам
    // (`preventDefault` в capture) — тогда сворачивается только он.
    // biome-ignore lint/a11y/noStaticElementInteractions: перехват Esc у составного виджета
    <div
      {...rest}
      className={rootClassName}
      onKeyDown={(event) => {
        rest.onKeyDown?.(event);
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className={cls.bar}>
        <div className={cls.search}>
          <SearchIcon className={cls.searchIcon} aria-hidden />
          <Input
            type="text"
            value={query}
            autoFocus
            role="combobox"
            aria-label={labels.field}
            aria-expanded={!empty}
            aria-controls={empty ? undefined : listId}
            aria-autocomplete="list"
            aria-activedescendant={activeCandidate ? optionId(active) : undefined}
            placeholder={labels.placeholder}
            onChange={(event) => {
              setQuery(event.target.value);
              onQueryChange?.(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                // Только пикер: окно вокруг не закрывается и не теряет набранное.
                event.preventDefault();
                event.stopPropagation();
                close();
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setActive(nextMemberOption(ordered, active, event.key === 'ArrowDown' ? 1 : -1));
              } else if (event.key === 'Enter') {
                // Без подсвеченной строки Enter тоже гасится: иначе он отправил бы
                // форму вокруг («Новое пространство»).
                event.preventDefault();
                if (activeCandidate) {
                  pick(activeCandidate);
                }
              }
            }}
          />
        </div>
        {roles && roles.length > 0 ? (
          <Select
            className={cls.role}
            aria-label={labels.role}
            sheetTitle={labels.roleSheetTitle}
            options={roles.map((option) => ({ ...option }))}
            optionStyle="picker"
            dropdownAlign="end"
            dropdownWidth="wide"
            size={sheet ? 'touch' : 'default'}
            presentation={sheet ? 'sheet' : 'panel'}
            value={role}
            onChange={(value) => setRole(String(value))}
          />
        ) : null}
      </div>
      {error ? (
        <div role="alert" className={cls.failed}>
          <span>{labels.failed}</span>
          {onRetry ? (
            <Button type="button" variant="link" size="small" onClick={onRetry}>
              {labels.retry}
            </Button>
          ) : null}
        </div>
      ) : null}
      {empty ? (
        error ? null : (
          <p role="status" className={cls.status}>
            {loading ? labels.loading : labels.empty}
          </p>
        )
      ) : (
        <>
          <div id={listId} role="listbox" aria-label={labels.results} className={cls.list}>
            {grouped
              ? groups.map((group) => (
                  // biome-ignore lint/a11y/useSemanticElements: группа опций внутри listbox (ARIA), не fieldset формы
                  <div key={group.kind} role="group" aria-labelledby={`${listId}-${group.kind}`}>
                    <span id={`${listId}-${group.kind}`} className={cls.group}>
                      {group.kind === 'department' ? labels.departments : labels.people}
                    </span>
                    {group.candidates.map(renderOption)}
                  </div>
                ))
              : ordered.map(renderOption)}
          </div>
          {loading ? (
            // Люди уже есть, отделы ещё в пути: строки не ждут обхода справочника.
            <p role="status" className={cls.hint}>
              {labels.loading}
            </p>
          ) : null}
          {hint ? <p className={cls.hint}>{hint}</p> : null}
        </>
      )}
    </div>
  );
};
