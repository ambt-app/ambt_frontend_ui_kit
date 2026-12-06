import { OrganizationIcon, SearchIcon } from '@ambt-app/icons/react';
import { type FC, useEffect, useId, useMemo, useState } from 'react';
import {
  memberPickerClassNames as cls,
  groupMemberCandidates,
  type MemberCandidate,
  memberInitials,
  nextMemberOption,
} from '../../core';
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

/** Плашка человека (инициалы) или отдела (значок организации). */
export const MemberBadge: FC<{
  kind: MemberCandidate['kind'];
  name: string;
  initials?: string;
  gone?: boolean;
}> = ({ kind, name, initials, gone = false }) =>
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
    <span aria-hidden="true" className={cls.badge}>
      {initials ?? memberInitials(name)}
    </span>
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
  const [role, setRole] = useState(defaultRole ?? roles?.[0]?.value);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const optionId = (index: number): string => `${listId}-${index}`;

  const items = useMemo(() => groupMemberCandidates(candidates, grouped), [candidates, grouped]);
  // Порядок стрелок — порядок на экране: отделы, затем люди.
  const ordered = useMemo(
    () => items.flatMap((item) => (item.type === 'candidate' ? [item.candidate] : [])),
    [items],
  );

  // Новая выдача — подсветка на первой выбираемой строке (кадр NF-31.3).
  useEffect(() => {
    setActive(nextMemberOption(ordered, -1, 1));
  }, [ordered]);

  const setOpen = (next: boolean): void => {
    if (openProp === undefined) {
      setOpenState(next);
    }
    onOpenChange?.(next);
    if (!next) {
      setQuery('');
      onQueryChange?.('');
    }
  };

  const pick = (candidate: MemberCandidate): void => {
    if (candidate.added) {
      return;
    }
    onPick(candidate, roles ? role : undefined);
    if (closeOnPick) {
      setOpen(false);
    }
  };

  const rootClassName = [cls.root, sheet ? cls.sheet : null, className].filter(Boolean).join(' ');

  if (!open) {
    return (
      <div {...rest} className={rootClassName}>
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

  const empty = ordered.length === 0;
  const activeCandidate = ordered[active];

  return (
    <div {...rest} className={rootClassName}>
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
                setOpen(false);
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setActive(nextMemberOption(ordered, active, event.key === 'ArrowDown' ? 1 : -1));
              } else if (event.key === 'Enter' && activeCandidate) {
                event.preventDefault();
                pick(activeCandidate);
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
            size="touch"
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
            {items.map((item) => {
              if (item.type === 'group') {
                return (
                  <span key={`group-${item.kind}`} role="presentation" className={cls.group}>
                    {item.kind === 'department' ? labels.departments : labels.people}
                  </span>
                );
              }
              const { candidate } = item;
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
                  />
                  <span className={cls.copy}>
                    <span className={cls.name}>{candidate.name}</span>
                    {candidate.note ? <span className={cls.note}>{candidate.note}</span> : null}
                  </span>
                  {candidate.added ? <span className={cls.added}>{labels.added}</span> : null}
                </div>
              );
            })}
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
