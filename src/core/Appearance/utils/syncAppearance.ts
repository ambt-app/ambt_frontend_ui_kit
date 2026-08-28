import { APPEARANCE_CHANGED_EVENT } from '../model/events';
import { DEFAULT_APPEARANCE } from '../model/storage';
import type { AppearancePreference } from '../model/types';
import { applyAppearance } from './applyAppearance';
import { isAppearancePreference } from './isAppearancePreference';
import { readAppearance } from './readAppearance';
import { PREFERS_DARK_QUERY } from './resolveAppearanceMode';
import { writeAppearance } from './writeAppearance';

/**
 * Связывает документ с контрактом оформления: начальное применение снапшота,
 * подписка на выбор человека и слежение за системной темой.
 *
 * Вызывает это тот, кто владеет `documentElement`: хост приложения, а в
 * standalone — собственный bootstrap ремоута. Потребителей трое, и без общего
 * биндера это три рукописные копии, которые разъедутся поодиночке.
 *
 * Начальное `apply` дублирует инлайн-скрипт хоста намеренно: тот мог не
 * отработать (CSP, приватный режим), а повторная запись тех же атрибутов
 * ничего не стоит.
 *
 * Слушатель системной темы ставится один раз и проверяет предпочтение внутри, а
 * не переподписывается на каждую смену: пока предпочтение равно `system`,
 * документ обязан следовать за системой на лету — иначе смена темы ОС при
 * открытой вкладке не доехала бы до документа до перезагрузки, то есть ровно в
 * том сценарии, ради которого режим и существует (ADR-026, решение 5).
 *
 * Возвращает функцию отписки.
 */
export const syncAppearance = (): (() => void) => {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  let preference: AppearancePreference = readAppearance() ?? DEFAULT_APPEARANCE;

  applyAppearance(preference);

  const onAppearanceChanged = (event: WindowEventMap[typeof APPEARANCE_CHANGED_EVENT]): void => {
    // Снапшот приходит из чужого микрофронтенда: форму проверяем, как и у
    // значения из хранилища. Негодное намерение игнорируем целиком, а не
    // применяем половину осей.
    if (!isAppearancePreference(event.detail)) {
      return;
    }

    // Ровно три оси, а не detail целиком: структурная типизация пропускает
    // лишние поля, и без среза они уехали бы в снапшот и пережили перезагрузку —
    // а снапшот обязан быть «JSON ровно этой формы» (ADR-026, решение 6).
    const { style, scheme, mode } = event.detail;
    preference = { style, scheme, mode };
    // Атрибуты ставим независимо от успеха записи: перекраска — то, что человек
    // видит сейчас, а о несохранённом выборе он узнает от экрана оформления.
    writeAppearance(preference);
    applyAppearance(preference);
  };

  const onSystemChange = (): void => {
    if (preference.mode === 'system') {
      applyAppearance(preference);
    }
  };

  const media =
    typeof window.matchMedia === 'function' ? window.matchMedia(PREFERS_DARK_QUERY) : null;

  window.addEventListener(APPEARANCE_CHANGED_EVENT, onAppearanceChanged);
  media?.addEventListener('change', onSystemChange);

  return () => {
    window.removeEventListener(APPEARANCE_CHANGED_EVENT, onAppearanceChanged);
    media?.removeEventListener('change', onSystemChange);
  };
};
