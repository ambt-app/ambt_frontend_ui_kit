import { type FC, useId } from 'react';
import { hasContent, personCardClassNames, resolvePersonCardView } from '../../core';
import { Avatar } from '../Avatar';
import { EntityDrawerState } from '../EntityDrawerState';
import type { PersonCardProps, PersonCardSectionProps } from './model/types';

/**
 * Карточка человека в шторке хоста (ADR-074, решение 9). Логика — в ядре
 * (`core/PersonCard`), здесь — разметка. Ставится в `Drawer` с `flush` и
 * `width="narrow"`; на ≤ 767 шторка — экран целиком.
 *
 * Корень — `article` с именем по заголовку. Бывший участник и сбой — общий
 * вид состояния шторки (`EntityDrawerState`): без данных и сырого id.
 */
export const PersonCard: FC<PersonCardProps> = ({
  status = 'ready',
  name,
  initials,
  avatar,
  position,
  email,
  department,
  memberRole,
  joined,
  emailLabel = 'Email',
  departmentLabel = 'Department',
  roleLabel = 'Role',
  joinedLabel = 'Member since',
  onClose,
  closeLabel = 'Close',
  onRetry,
  retryLabel,
  stateTitle,
  stateDescription,
  loadingLabel = 'Loading',
  className,
  children,
  ...rest
}) => {
  const nameId = useId();
  const view = resolvePersonCardView({
    status,
    facts: [
      { key: 'email', value: email },
      { key: 'department', value: department },
      { key: 'role', value: memberRole },
      { key: 'joined', value: joined },
    ],
    hasBlocks: hasContent(children),
    className,
  });

  if (!view.showCard) {
    return (
      // Атрибуты потребителя (`id`, `ref`, `data-*`) — и на корне состояния:
      // иначе они пропадали бы ровно при переходе в `former` или `error`.
      <EntityDrawerState
        {...rest}
        state={view.stateKind ?? 'error'}
        title={stateTitle}
        description={stateDescription}
        onClose={onClose}
        closeLabel={closeLabel}
        onRetry={onRetry}
        retryLabel={retryLabel}
        className={className}
      />
    );
  }

  const labels = {
    email: emailLabel,
    department: departmentLabel,
    role: roleLabel,
    joined: joinedLabel,
  };

  return (
    <article
      {...rest}
      className={view.rootClassName}
      aria-labelledby={view.loading ? undefined : nameId}
      aria-label={view.loading ? loadingLabel : undefined}
      aria-busy={view.loading || undefined}
    >
      {onClose ? (
        <div className={personCardClassNames.top}>
          <button type="button" className={personCardClassNames.close} onClick={onClose}>
            {closeLabel} <span aria-hidden="true">✕</span>
          </button>
        </div>
      ) : null}
      <div className={personCardClassNames.scroll}>
        <header className={personCardClassNames.header}>
          <Avatar size={64} tone={view.loading ? 'secondary' : 'primary'} aria-hidden="true">
            {view.loading ? null : (avatar ?? initials)}
          </Avatar>
          <div className={personCardClassNames.identity}>
            {view.loading ? (
              <>
                <span
                  className={`${personCardClassNames.placeholder} ${personCardClassNames.placeholderName}`}
                  aria-hidden="true"
                />
                <span
                  className={`${personCardClassNames.placeholder} ${personCardClassNames.placeholderLine}`}
                  aria-hidden="true"
                />
              </>
            ) : (
              <>
                <h2 id={nameId} className={personCardClassNames.name}>
                  {name}
                </h2>
                {position ? <p className={personCardClassNames.position}>{position}</p> : null}
              </>
            )}
          </div>
        </header>
        {view.facts.length > 0 ? (
          <dl className={personCardClassNames.facts}>
            {view.facts.map((fact) => (
              <div key={fact.key} className={personCardClassNames.fact}>
                <dt className={personCardClassNames.factLabel}>{labels[fact.key]}</dt>
                <dd className={personCardClassNames.factValue}>
                  {fact.key === 'email' ? (
                    <a className={personCardClassNames.email} href={`mailto:${fact.value}`}>
                      {fact.value}
                    </a>
                  ) : (
                    fact.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {view.showBlocks ? <div className={personCardClassNames.blocks}>{children}</div> : null}
      </div>
    </article>
  );
};

/** Блок продукта в карточке человека: «Задачи» и список под подписью. */
export const PersonCardSection: FC<PersonCardSectionProps> = ({
  title,
  className,
  children,
  ...rest
}) => {
  const titleId = useId();

  return (
    <section
      {...rest}
      className={[personCardClassNames.section, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
    >
      <h3 id={titleId} className={personCardClassNames.sectionTitle}>
        {title}
      </h3>
      {children}
    </section>
  );
};
