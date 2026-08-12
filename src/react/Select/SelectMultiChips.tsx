import { type FC, useLayoutEffect, useRef, useState } from 'react';
import { planSelectChipsOverflow, type SelectOption } from '../../core';
import { Chip } from '../Chip';

const CHIPS_GAP = 6;

interface SelectMultiChipsProps {
  options: SelectOption[];
  disabled?: boolean;
  chipsClassName: string;
  chipsMeasureClassName: string;
  chipsOverflowClassName: string;
  onRemove: (value: string) => void;
}

/** Однострочные чипы multi-select: лишние сворачиваются в `+N`. */
export const SelectMultiChips: FC<SelectMultiChipsProps> = ({
  options,
  disabled = false,
  chipsClassName,
  chipsMeasureClassName,
  chipsOverflowClassName,
  onRemove,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(options.length);
  const optionsKey = options.map((option) => `${option.value}:${option.label}`).join('\0');

  // Пересчёт при смене набора чипов (optionsKey) и на resize контейнера.
  // biome-ignore lint/correctness/useExhaustiveDependencies: optionsKey — ключ набора выбранных опций
  useLayoutEffect(() => {
    const container = containerRef.current;
    const measureRow = measureRef.current;
    if (!container || !measureRow) {
      return;
    }

    const recompute = () => {
      const availableWidth = container.clientWidth;
      // 0 — layout ещё не измерен (jsdom / скрытый контейнер): не сворачиваем в +N.
      if (availableWidth <= 0) {
        setVisibleCount(measureRow.querySelectorAll('[data-select-chip-measure]').length);
        return;
      }
      const chipEls = measureRow.querySelectorAll<HTMLElement>('[data-select-chip-measure]');
      const overflowEl = measureRow.querySelector<HTMLElement>('[data-select-overflow-measure]');
      const chipWidths = Array.from(chipEls, (el) => el.offsetWidth);
      const overflowChipWidth = overflowEl?.offsetWidth ?? 0;
      const plan = planSelectChipsOverflow(
        chipWidths,
        availableWidth,
        CHIPS_GAP,
        overflowChipWidth,
      );
      setVisibleCount(plan.visibleCount);
    };

    recompute();
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(recompute);
    observer.observe(container);
    return () => observer.disconnect();
  }, [optionsKey]);

  const visibleOptions = options.slice(0, visibleCount);
  const overflowCount = Math.max(0, options.length - visibleCount);

  return (
    <>
      <div ref={containerRef} className={chipsClassName}>
        {/* Клик по телу чипа всплывает к field и открывает Select; stop — только на dismiss. */}
        {visibleOptions.map((option) => (
          <Chip
            key={option.value}
            dismissible
            disabled={disabled}
            dismissLabel={`Remove ${option.label}`}
            onDismiss={() => onRemove(option.value)}
          >
            {option.label}
          </Chip>
        ))}
        {overflowCount > 0 ? (
          <Chip
            className={chipsOverflowClassName}
            dismissible={false}
            disabled={disabled}
            aria-label={`${overflowCount} more selected`}
          >
            +{overflowCount}
          </Chip>
        ) : null}
      </div>

      <div ref={measureRef} className={chipsMeasureClassName} aria-hidden="true">
        {options.map((option) => (
          <span key={option.value} data-select-chip-measure="">
            <Chip dismissible disabled={disabled}>
              {option.label}
            </Chip>
          </span>
        ))}
        <span data-select-overflow-measure="">
          <Chip dismissible={false} disabled={disabled}>
            +{options.length}
          </Chip>
        </span>
      </div>
    </>
  );
};
