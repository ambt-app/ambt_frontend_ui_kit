import {
  type FC,
  type MouseEvent,
  type PropsWithChildren,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { hasModalDialogOpen, prefersReducedMotion, resolveDrawerView } from '../../core';
import type { DrawerProps } from './model/types';

/**
 * Страховка на случай, если `animationend` не придёт: кадры могли быть сняты
 * стилистикой (у Бетона выхода нет вовсе) или подменены потребителем. Без неё
 * шторка осталась бы в DOM навсегда, перехватывая щелчки по странице.
 *
 * Заведомо длиннее самой долгой стилистики (Иней — 0.3s).
 */
const EXIT_FALLBACK_MS = 600;

/**
 * Шторка справа (ADR-030).
 *
 * НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
 * закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
 * модальным диалогом, селектор находил бы её — Esc не закрывал бы её никогда.
 */
export const Drawer: FC<PropsWithChildren<DrawerProps>> = ({
  open,
  title,
  subtitle,
  overline,
  closeLabel,
  closeAriaLabel,
  actions,
  onClose,
  className,
  children,
  ...rest
}) => {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const view = resolveDrawerView({ closing, className });

  /**
   * Свежий `onClose` в ссылке: слушатель Esc вешается один раз за жизнь панели,
   * а потребитель почти всегда передаёт инлайновую стрелку — эффект с ним в
   * зависимостях пересоздавал бы слушателя на каждый перерендер родителя.
   */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return;
    }
    // Закрывать нечего: шторка и так не смонтирована.
    setMounted((wasMounted) => {
      if (!wasMounted) {
        return false;
      }
      // Кадров не будет — исчезаем сразу, иначе ждали бы события, которого нет.
      if (prefersReducedMotion()) {
        return false;
      }
      setClosing(true);
      return true;
    });
  }, [open]);

  // Страховка от неприходящего `animationend`.
  useEffect(() => {
    if (!closing) {
      return;
    }
    const timer = setTimeout(() => {
      setClosing(false);
      setMounted(false);
    }, EXIT_FALLBACK_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [closing]);

  /**
   * Фокус уходит на саму панель, а не на первый орган управления: элемент при
   * программном фокусе матчит `:focus-visible`, и кольцо загоралось бы при
   * каждом открытии мышью. Панель с `tabindex="-1"` объявляет себя по
   * заголовку, дальше Tab идёт внутрь по порядку.
   */
  useEffect(() => {
    if (mounted && !closing) {
      panelRef.current?.focus();
    }
  }, [mounted, closing]);

  useEffect(() => {
    if (!mounted) {
      return;
    }
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || hasModalDialogOpen()) {
        return;
      }
      event.preventDefault();
      closeRef.current();
    };
    document.addEventListener('keydown', onKeydown);
    return () => {
      document.removeEventListener('keydown', onKeydown);
    };
  }, [mounted]);

  if (!mounted) {
    return null;
  }

  /** Щелчок пришёл на затемнение, а не в панель. */
  const onLayerClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: затемнение закрывает шторку щелчком, клавиатурный путь — Escape и «Закрыть»
    // biome-ignore lint/a11y/useKeyWithClickEvents: у затемнения нет своей клавиатурной роли
    <div {...rest} className={view.className} onClick={onLayerClick}>
      <section
        ref={panelRef}
        className={view.panelClassName}
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        onAnimationEnd={(event) => {
          // Панель играет две анимации за жизнь — появление и выход. Событие
          // появления приходит сюда же, поэтому решает флаг, а не сам факт
          // события. Чужие кадры изнутри панели отсекаем по цели: они всплывают
          // тем же событием.
          if (!closing || event.target !== panelRef.current) {
            return;
          }
          setClosing(false);
          setMounted(false);
        }}
      >
        <div className={view.headerClassName}>
          <div className={view.infoClassName}>
            {overline}
            <h2 id={titleId} className={view.titleClassName}>
              {title}
            </h2>
            {subtitle ? (
              <p id={subtitleId} className={view.subtitleClassName}>
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className={view.closeClassName}
            aria-label={closeAriaLabel}
            onClick={onClose}
          >
            {closeLabel} <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className={view.bodyClassName}>{children}</div>

        {actions}
      </section>
    </div>
  );
};
