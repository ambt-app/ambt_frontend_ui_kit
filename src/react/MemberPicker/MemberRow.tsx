import { CloseIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { memberPickerClassNames as cls } from '../../core';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Select } from '../Select';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { MemberBadge } from './MemberPicker';
import type { MemberRowProps } from './model/types';

/**
 * Строка участника (WK-28, NF-31.2; ADR-031 — перенесена из ремоута вики):
 * плашка, имя, почта или «Отдел · N чел.», роль выбором и «Убрать» (на 375 —
 * крестик 44 с тем же именем). Удалённый отдел — без роли, только «Убрать»;
 * только чтение — роль словом. Корень — `<li>`: строки стоят в списке потребителя.
 */
export const MemberRow: FC<MemberRowProps> = ({
  kind,
  name,
  note,
  initials,
  avatarSrc,
  badge,
  badgeMark,
  gone = false,
  resolving = false,
  roleValue,
  roles,
  onRoleChange,
  roleLabel,
  roleSheetTitle,
  readOnly = false,
  onRemove,
  removeLabel,
  presentation = 'auto',
  labels,
  className,
  ...rest
}) => {
  const sheet = useSheetPresentation(presentation) === 'sheet';
  const removeText = labels?.remove ?? 'Remove';
  const roleText = roles?.find((option) => option.value === roleValue)?.label ?? '';
  // На 375 бейдж сворачивается до значка у плашки (ADR-093 р. 12, NF-33.4):
  // словом он перенёс бы имя — рядом роль и крестик.
  const showMark = Boolean(badge && badgeMark && sheet);
  const avatar = (
    <MemberBadge kind={kind} name={name} initials={initials} src={avatarSrc} gone={gone} />
  );

  return (
    <li
      {...rest}
      className={[cls.row, sheet ? cls.rowSheet : null, gone ? cls.rowGone : null, className]
        .filter(Boolean)
        .join(' ')}
    >
      {showMark ? (
        <span className={cls.rowAvatar}>
          {avatar}
          {/* Значок несёт полное слово именем и подсказкой: буква одна ничего не скажет. */}
          <span role="img" aria-label={badge} title={badge} className={cls.rowMark}>
            {badgeMark}
          </span>
        </span>
      ) : (
        avatar
      )}
      <span className={cls.rowCopy}>
        {badge && !showMark ? (
          <span className={cls.rowNameLine}>
            <span className={cls.rowName}>{name}</span>
            <Badge status="neutral">{badge}</Badge>
          </span>
        ) : (
          <span className={cls.rowName}>{name}</span>
        )}
        {note ? (
          <span
            className={kind === 'user' && !gone ? `${cls.rowNote} ${cls.rowNoteMono}` : cls.rowNote}
          >
            {note}
          </span>
        ) : null}
      </span>
      {readOnly ? (
        gone ? null : (
          <span className={cls.rowRoleText}>{roleText}</span>
        )
      ) : (
        <>
          {gone || !roles ? (
            // Роли нет — место под ней пустое: «Убрать» стоит вровень с соседями.
            sheet ? null : (
              <span aria-hidden="true" className={cls.rowSpacer} />
            )
          ) : (
            <Select
              className={cls.rowRole}
              aria-label={roleLabel ?? name}
              sheetTitle={roleSheetTitle}
              // Строка пикера кита (K-17): на компьютере пояснение второй строкой и
              // список шире поля, вровень правым краем; на 375 — лист.
              options={roles.map((option) => ({ ...option }))}
              optionStyle="picker"
              dropdownAlign="end"
              dropdownWidth="wide"
              size={sheet ? 'touch' : 'default'}
              presentation={sheet ? 'sheet' : 'panel'}
              value={roleValue}
              onChange={(value) => onRoleChange?.(String(value))}
            />
          )}
          {onRemove ? (
            sheet ? (
              <Button
                type="button"
                variant="ghost"
                iconOnly
                size="large"
                className={cls.rowRemove}
                icon={<CloseIcon />}
                aria-label={removeLabel ?? removeText}
                disabled={resolving}
                onClick={onRemove}
              />
            ) : (
              <Button
                type="button"
                variant="link"
                tone="muted"
                className={cls.rowRemove}
                aria-label={removeLabel}
                disabled={resolving}
                onClick={onRemove}
              >
                {removeText}
              </Button>
            )
          ) : null}
        </>
      )}
    </li>
  );
};
