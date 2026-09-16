import type { ModalOverflowState } from './model/types';

/**
 * Полпикселя дробной раскладки: `scrollHeight` целый, `clientHeight` тоже, но
 * округляются они по-разному, и без допуска тело ровно по содержимому считалось
 * бы прокручиваемым на один пиксель.
 */
const TOLERANCE_PX = 1;

const NO_OVERFLOW: ModalOverflowState = { overflow: false, end: true };

/** Прочитать, прокручивается ли тело и дошла ли прокрутка до низа. */
export const readModalOverflow = (body: HTMLElement | null): ModalOverflowState => {
  if (!body) {
    return NO_OVERFLOW;
  }
  const overflow = body.scrollHeight - body.clientHeight > TOLERANCE_PX;
  if (!overflow) {
    return NO_OVERFLOW;
  }
  return {
    overflow,
    end: body.scrollTop + body.clientHeight >= body.scrollHeight - TOLERANCE_PX,
  };
};

const scheduleFrame = (callback: () => void): (() => void) => {
  if (typeof requestAnimationFrame === 'function') {
    const frame = requestAnimationFrame(callback);
    return () => {
      cancelAnimationFrame(frame);
    };
  }
  const timer = setTimeout(callback, 0);
  return () => {
    clearTimeout(timer);
  };
};

/**
 * Следить за переполнением тела. Колбэк зовётся только на смену состояния — в том
 * числе сразу, если тело уже прокручивается. Возвращает функцию снятия.
 *
 * Одного `ResizeObserver` на теле мало: тело упирается в потолок диалога (88vh),
 * и когда содержимое растёт дальше, размер самого тела уже не меняется — меняется
 * `scrollHeight`, о котором наблюдатель не сообщает. Поэтому наблюдаются и прямые
 * дети тела, а их список — через `MutationObserver`.
 *
 * Пересчёт после изменения размеров — в следующем кадре, а не в колбэке
 * наблюдателя: состояние переполнения само меняет поля шапки, тела и подвала, и
 * такая правка внутри колбэка давала бы «ResizeObserver loop completed with
 * undelivered notifications». Прокрутка меняет только затухание, размеров не
 * трогает, поэтому её пересчёт — сразу.
 */
export const observeModalOverflow = (
  body: HTMLElement | null,
  onChange: (state: ModalOverflowState) => void,
): (() => void) => {
  if (!body) {
    return () => undefined;
  }

  let last = NO_OVERFLOW;
  const check = (): void => {
    const next = readModalOverflow(body);
    if (next.overflow !== last.overflow || next.end !== last.end) {
      last = next;
      onChange(next);
    }
  };

  // Признак ожидания отдельно от отмены: кадр может отработать раньше, чем
  // `scheduleFrame` вернёт свою отмену, и тогда ненулевая отмена навсегда
  // заперла бы следующие пересчёты.
  let pending = false;
  let cancelFrame: (() => void) | null = null;
  const scheduleCheck = (): void => {
    if (pending) {
      return;
    }
    pending = true;
    cancelFrame = scheduleFrame(() => {
      pending = false;
      check();
    });
  };

  body.addEventListener('scroll', check, { passive: true });
  check();

  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleCheck) : null;
  const observeChildren = (): void => {
    if (!resize) {
      return;
    }
    resize.disconnect();
    resize.observe(body);
    for (const child of Array.from(body.children)) {
      resize.observe(child);
    }
  };
  observeChildren();

  const mutations =
    typeof MutationObserver === 'function'
      ? new MutationObserver(() => {
          observeChildren();
          scheduleCheck();
        })
      : null;
  mutations?.observe(body, { childList: true });

  return () => {
    cancelFrame?.();
    body.removeEventListener('scroll', check);
    resize?.disconnect();
    mutations?.disconnect();
  };
};
