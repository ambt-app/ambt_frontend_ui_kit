import {
  type FC,
  type MouseEvent,
  type PropsWithChildren,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  measurePopover,
  type PopoverPlan,
  raiseSelectDropdown,
  resolvePopoverPanelStyle,
  resolvePopoverView,
  resolveSelectDropdownTarget,
  shouldReturnPopoverFocus,
} from '../../core';
import type { PopoverProps } from './model/types';

/**
 * Поповер выбора у якоря (прототип :1144–1146): прозрачный перехватчик во весь
 * экран и панель над ним. Внутрь кладут список с поиском или календарь.
 *
 * Слой и цель портала — те же, что у панели `Select`
 * (`resolveSelectDropdownTarget`, `raiseSelectDropdown`): ближайший `<dialog>`
 * от якоря, иначе `body`, и верхний слой браузера поверх чужих `z-index`.
 */
export const Popover: FC<PropsWithChildren<PopoverProps>> = ({
  open,
  anchor,
  width,
  label,
  onClose,
  initialFocus,
  className,
  children,
  ...rest
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [plan, setPlan] = useState<PopoverPlan | null>(null);
  /** Нажатие пришло на перехватчик, а не в панель — см. `onLayerMouseDown`. */
  const pressedOnLayer = useRef(false);
  /** Фокус этого открытия уже поставлен: перезамер на ресайзе его не отнимает. */
  const focusedRef = useRef(false);
  const shown = open && anchor !== null;
  const view = resolvePopoverView({ className });

  /**
   * Свежий `onClose` в ссылке: слушатель Esc вешается на время открытия, а
   * потребитель почти всегда передаёт инлайновую стрелку — эффект с ним в
   * зависимостях пересоздавал бы слушателя на каждый перерендер родителя.
   */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Цель портала берётся от якоря и только на открытии. Эффект стоит ПЕРВЫМ:
  // пока цели нет, панели в документе нет тоже, и мерить ниже было бы нечего.
  useLayoutEffect(() => {
    setPortalTarget(shown ? resolveSelectDropdownTarget(anchor) : null);
  }, [shown, anchor]);

  // Координаты: замер сразу после вставки в документ и на ресайзе.
  // useLayoutEffect, а не useEffect, — иначе кадр между вставкой и замером
  // успел бы показать панель без координат.
  useLayoutEffect(() => {
    if (!shown || !portalTarget || !anchor) {
      setPlan(null);
      return;
    }
    // В верхний слой — до замера: попадание туда снимает обрезку чужими
    // контекстами, а размеры панели от этого не меняются. Поднимается слой
    // целиком, а не панель: перехватчик обязан лечь поверх всего, что под ним.
    raiseSelectDropdown(layerRef.current);
    const measure = (): void => {
      const panel = panelRef.current;
      if (panel) {
        setPlan(measurePopover(anchor, panel, width));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [shown, portalTarget, anchor, width]);

  /**
   * Esc закрывает поповер и помечается обработанным.
   *
   * Слушатель на документе в фазе ПЕРЕХВАТА: шторка вешает свой на документ
   * раньше, в фазе всплытия, и без захвата её слушатель срабатывал бы первым —
   * одно нажатие уносило бы и поповер, и шторку. Захват ставит поповер первым
   * (верхний слой — первым), а `preventDefault` шторка видит и пропускает
   * нажатие (1674fde). `stopPropagation` не нужен и вреден: событие должно
   * дойти до документа, иначе проверку `defaultPrevented` там нечему делать.
   */
  useEffect(() => {
    if (!shown) {
      return;
    }
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      event.preventDefault();
      closeRef.current('escape');
    };
    document.addEventListener('keydown', onKeydown, true);
    return () => {
      document.removeEventListener('keydown', onKeydown, true);
    };
  }, [shown]);

  // Фокус — после замера: до него панель скрыта (`visibility: hidden`), а
  // скрытый элемент фокус не принимает.
  useEffect(() => {
    if (!shown) {
      focusedRef.current = false;
      return;
    }
    if (!plan || focusedRef.current) {
      return;
    }
    focusedRef.current = true;
    (initialFocus?.current ?? panelRef.current)?.focus();
  }, [shown, plan, initialFocus]);

  // Возврат фокуса на якорь. Очистка эффекта бежит уже после коммита, в
  // котором панель сняли, — фокус к этому моменту либо упал в `body` вместе с
  // ней, либо стоит там, куда его перевёл потребитель.
  useEffect(() => {
    if (!shown || !anchor) {
      return;
    }
    return () => {
      if (shouldReturnPopoverFocus(anchor)) {
        anchor.focus();
      }
    };
  }, [shown, anchor]);

  if (!shown || !portalTarget) {
    return null;
  }

  /**
   * Нажатие пришло на перехватчик, а не в панель.
   *
   * Закрывает `click`, а не нажатие: сними слой по `mousedown` — и `click` от
   * пальца достался бы тому, что под ним (соседняя плашка открылась бы). Одной
   * цели `click` при этом мало: он приходит на ОБЩЕГО предка целей нажатия и
   * отпускания, и выделение текста в поиске, отпущенное над перехватчиком,
   * закрывало бы поповер. Тот же флаг и по той же причине держат шторка и
   * модалка.
   */
  const onLayerMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    pressedOnLayer.current = event.target === event.currentTarget;
  };

  const onLayerClick = (event: MouseEvent<HTMLDivElement>): void => {
    const startedOnLayer = pressedOnLayer.current;
    pressedOnLayer.current = false;
    if (startedOnLayer && event.target === event.currentTarget) {
      onClose('outside');
    }
  };

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: перехватчик закрывает поповер щелчком мимо, клавиатурный путь — Escape
    // biome-ignore lint/a11y/useKeyWithClickEvents: у перехватчика нет своей клавиатурной роли
    <div
      ref={layerRef}
      className={view.layerClassName}
      onMouseDown={onLayerMouseDown}
      onClick={onLayerClick}
    >
      <div
        {...rest}
        ref={panelRef}
        className={view.panelClassName}
        style={resolvePopoverPanelStyle(plan)}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    portalTarget,
  );
};
