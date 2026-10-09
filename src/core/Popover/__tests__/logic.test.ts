import { afterEach, describe, expect, it, vi } from 'vitest';
import { actionSheetClassNames } from '../../ActionSheet/classNames';
import { sheetClassNames } from '../../shared/sheet';
import { popoverClassNames } from '../classNames';
import {
  resolvePopoverPanelStyle,
  resolvePopoverTabTarget,
  resolvePopoverView,
  shouldPopoverTakeEscape,
  shouldReturnPopoverFocus,
} from '../logic';

describe('resolvePopoverView', () => {
  it('names the layer and the panel', () => {
    expect(resolvePopoverView({})).toEqual({
      layerClassName: popoverClassNames.layer,
      panelClassName: popoverClassNames.panel,
      sheetBackdropClassName: sheetClassNames.backdrop,
      sheetExitClassName: sheetClassNames.exit,
      sheetTitleClassName: actionSheetClassNames.title,
      bodyClassName: popoverClassNames.body,
      isSheet: false,
    });
  });

  // ADR-058: лист — тот же перехватчик с общим слоем листа, а поверхность —
  // лист во всю ширину вместо панели у якоря. Класс потребителя — на ней же.
  it('turns the layer and the panel into a sheet', () => {
    const view = resolvePopoverView({ className: 'task-pop', presentation: 'sheet' });

    expect(view.isSheet).toBe(true);
    expect(view.layerClassName.split(' ')).toEqual([
      popoverClassNames.layer,
      sheetClassNames.layer,
      popoverClassNames.layerSheet,
    ]);
    expect(view.panelClassName.split(' ')).toEqual([
      sheetClassNames.surface,
      sheetClassNames.surfacePinned,
      sheetClassNames.surfaceCollapsed,
      actionSheetClassNames.root,
      popoverClassNames.sheet,
      'task-pop',
    ]);
    // Содержимое — в той же обёртке, что в панели, только колонкой листа: при
    // смене вида оно не пересоздаётся.
    expect(view.bodyClassName).toBe(sheetClassNames.content);
  });

  // L3-24g: положение листа — класс поверхности; лист открывается свёрнутым.
  it('marks the detent of the sheet on its surface', () => {
    const expanded = resolvePopoverView({ presentation: 'sheet', detent: 'expanded' });

    expect(expanded.panelClassName.split(' ')).toContain(sheetClassNames.surfaceExpanded);
    expect(expanded.panelClassName.split(' ')).not.toContain(sheetClassNames.surfaceCollapsed);
    // Панели положение ни к чему.
    expect(resolvePopoverView({ detent: 'expanded' }).panelClassName).toBe(popoverClassNames.panel);
  });

  // Класс потребителя — на панель: поверхность — она, перехватчик прозрачен.
  it('puts the consumer className on the panel', () => {
    const view = resolvePopoverView({ className: 'task-pop' });

    expect(view.panelClassName).toBe(`${popoverClassNames.panel} task-pop`);
    expect(view.layerClassName).toBe(popoverClassNames.layer);
  });
});

describe('resolvePopoverPanelStyle', () => {
  // Без плана панель вставлена, но не видна: иначе легла бы в левый верхний угол.
  it('hides the panel until it is measured', () => {
    expect(resolvePopoverPanelStyle(null)).toEqual({ visibility: 'hidden' });
  });

  // Раскрытая вниз держится за верхнюю кромку и растёт от якоря вниз.
  it('pins a panel below the anchor by its top edge', () => {
    expect(
      resolvePopoverPanelStyle({
        left: 12,
        top: 146,
        bottom: 404,
        width: 280,
        maxHeight: 642,
        placement: 'bottom',
      }),
    ).toEqual({ left: '12px', top: '146px', width: '280px', maxHeight: '642px' });
  });

  // Раскрытая вверх держится за нижнюю: сменилась высота — край у якоря на месте.
  it('pins a panel above the anchor by its bottom edge', () => {
    expect(
      resolvePopoverPanelStyle({
        left: 12,
        top: 314,
        bottom: 146,
        width: 300,
        maxHeight: 642,
        placement: 'top',
      }),
    ).toEqual({ left: '12px', bottom: '146px', width: '300px', maxHeight: '642px' });
  });
});

describe('shouldReturnPopoverFocus', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Узел с фокусом сняли вместе с панелью — браузер отдал фокус `body`.
  it('returns the focus when it has fallen to the body', () => {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    (document.activeElement as HTMLElement | null)?.blur();

    expect(shouldReturnPopoverFocus(anchor)).toBe(true);
  });

  // Поповер внутри модалки: фокус, потерянный там, падает на сам `<dialog>`.
  it('returns the focus when it has fallen to the dialog holding the anchor', () => {
    const dialog = document.createElement('dialog');
    dialog.tabIndex = -1;
    const anchor = document.createElement('button');
    dialog.append(anchor);
    document.body.append(dialog);
    dialog.focus();

    expect(shouldReturnPopoverFocus(anchor)).toBe(true);
  });

  // Потребитель сам перевёл фокус на живой элемент — отнимать нельзя.
  it('leaves the focus alone when it stands on a live element', () => {
    const anchor = document.createElement('button');
    const other = document.createElement('input');
    document.body.append(anchor, other);
    other.focus();

    expect(shouldReturnPopoverFocus(anchor)).toBe(false);
  });
});

describe('shouldPopoverTakeEscape', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  const escapeKey = { key: 'Escape', defaultPrevented: false };

  const anchorIn = (parent: HTMLElement = document.body): HTMLElement => {
    const anchor = document.createElement('button');
    parent.append(anchor);
    return anchor;
  };

  /** jsdom `:modal` не знает — ответ на поиск модалок подменяется. */
  const openModals = (...dialogs: HTMLDialogElement[]): void => {
    const query = document.querySelectorAll.bind(document);
    vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) =>
      selector === 'dialog:modal' ? dialogs : query(selector)) as typeof document.querySelectorAll);
  };

  it('takes an Escape nobody has handled', () => {
    expect(shouldPopoverTakeEscape(escapeKey, anchorIn())).toBe(true);
  });

  it('ignores other keys', () => {
    expect(shouldPopoverTakeEscape({ key: 'Enter', defaultPrevented: false }, anchorIn())).toBe(
      false,
    );
  });

  // Внутренний обработчик уже закрыл своё — список, вложенный поповер.
  it('skips an Escape already handled', () => {
    expect(shouldPopoverTakeEscape({ key: 'Escape', defaultPrevented: true }, anchorIn())).toBe(
      false,
    );
  });

  // Гард навигации поверх: Esc его, а поповер под ним инертен.
  it('leaves Escape to a modal dialog over the popover', () => {
    const anchor = anchorIn();
    const guard = document.createElement('dialog');
    document.body.append(guard);
    openModals(guard);

    expect(shouldPopoverTakeEscape(escapeKey, anchor)).toBe(false);
  });

  // Модалка, в которой стоит якорь, — дом поповера: он уехал в неё же.
  it('takes Escape inside the modal dialog that holds the anchor', () => {
    const home = document.createElement('dialog');
    document.body.append(home);
    const anchor = anchorIn(home);
    openModals(home);

    expect(shouldPopoverTakeEscape(escapeKey, anchor)).toBe(true);
  });

  // Движок без `:modal` бросает на селекторе — поповер не должен онеметь.
  it('takes Escape where the engine does not know :modal', () => {
    vi.spyOn(document, 'querySelectorAll').mockImplementation(() => {
      throw new SyntaxError('unknown pseudo-class');
    });

    expect(shouldPopoverTakeEscape(escapeKey, anchorIn())).toBe(true);
  });
});

describe('resolvePopoverTabTarget', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const tabKey = { key: 'Tab', shiftKey: false, defaultPrevented: false };
  const shiftTabKey = { key: 'Tab', shiftKey: true, defaultPrevented: false };

  /**
   * Панель поповера с содержимым: строка поиска, две опции и кнопка внизу —
   * так устроен поповер исполнителя в шторке задачи.
   */
  const panelWith = (html: string): HTMLElement => {
    const panel = document.createElement('div');
    panel.tabIndex = -1;
    panel.innerHTML = html;
    document.body.append(panel);
    return panel;
  };

  const listPanel = (): HTMLElement =>
    panelWith(
      '<input aria-label="Поиск"><button type="button">Аня</button><button type="button">Борис</button>',
    );

  /** Органы управления панели по порядку — кортеж: сколько их, известно тут же. */
  const nodes = (panel: HTMLElement): [HTMLElement, HTMLElement, HTMLElement] =>
    Array.from(panel.querySelectorAll<HTMLElement>('input,button')) as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];

  it('sends Tab from the last control back to the first', () => {
    const panel = listPanel();
    const [search, , last] = nodes(panel);

    expect(resolvePopoverTabTarget(tabKey, panel, last)).toBe(search);
  });

  it('sends Shift+Tab from the first control to the last', () => {
    const panel = listPanel();
    const [search, , last] = nodes(panel);

    expect(resolvePopoverTabTarget(shiftTabKey, panel, search)).toBe(last);
  });

  // Середину ведёт платформа: перебери мы её сами — потеряли бы и группу
  // радиокнопок, и положительный `tabindex`.
  it('leaves a step inside the panel to the platform', () => {
    const panel = listPanel();
    const [search, middle] = nodes(panel);

    expect(resolvePopoverTabTarget(tabKey, panel, search)).toBeNull();
    expect(resolvePopoverTabTarget(shiftTabKey, panel, middle)).toBeNull();
  });

  // Так поповер и открывается: фокус на самой панели (`tabindex="-1"`). Вперёд
  // отсюда платформа зайдёт внутрь сама, назад — ушла бы из панели.
  it('treats the panel itself as the leading edge', () => {
    const panel = listPanel();
    const [, , last] = nodes(panel);

    expect(resolvePopoverTabTarget(shiftTabKey, panel, panel)).toBe(last);
    expect(resolvePopoverTabTarget(tabKey, panel, panel)).toBeNull();
  });

  // Узел чужой панели: в React синтетическое событие из вложенного поповера,
  // уехавшего своим порталом, всплывает и в слой внешнего. Круг внешнего на
  // такое нажатие не отвечает — иначе Shift+Tab из середины чужой открытой
  // панели утаскивал бы фокус к нему.
  it('leaves a press from outside the panel to whoever owns it', () => {
    const panel = listPanel();
    const outside = document.createElement('button');
    document.body.append(outside);

    expect(resolvePopoverTabTarget(shiftTabKey, panel, outside)).toBeNull();
    expect(resolvePopoverTabTarget(tabKey, panel, outside)).toBeNull();
    expect(resolvePopoverTabTarget(tabKey, panel, null)).toBeNull();
  });

  // День календаря вне точки табуляции (roving по APG) и выключенная кнопка
  // краями не считаются: платформа их пропускает, и круг обязан тоже.
  it('skips roving and disabled controls when it looks for the edges', () => {
    const panel = panelWith(
      '<button type="button" tabindex="-1">1</button>' +
        '<button type="button" tabindex="0">2</button>' +
        '<button type="button" disabled>3</button>',
    );
    const [roving, tabStop, off] = nodes(panel);

    expect(resolvePopoverTabTarget(tabKey, panel, tabStop)).toBe(tabStop);
    expect(resolvePopoverTabTarget(shiftTabKey, panel, roving)).toBe(tabStop);
    expect(resolvePopoverTabTarget(tabKey, panel, off)).toBe(tabStop);
  });

  // Содержимое `[hidden]` браузер из порядка табуляции убирает.
  it('skips controls hidden from the platform', () => {
    const panel = panelWith(
      '<button type="button">Аня</button><div hidden><button type="button">Борис</button></div>',
    );
    const [visible] = nodes(panel);

    expect(resolvePopoverTabTarget(tabKey, panel, visible)).toBe(visible);
  });

  // Спрятанный СТИЛЯМИ узел на краю панели — не край: фокус на него не встанет
  // никогда, и круг, считая краем его, молча отдавал бы Tab платформе — то есть
  // выпускал бы фокус из панели ровно там, где обязан его удержать.
  // Платформа отвечает про видимость только о том, о чём спросили: без
  // `visibilityProperty` узел с `visibility: hidden` для неё видим. Спроси круг
  // не о том — край снова считался бы по спрятанному узлу, и Tab ушёл бы наружу.
  it('asks the platform about visibility, not only about display', () => {
    const panel = panelWith(
      '<button type="button">Аня</button><button type="button">Борис</button>',
    );
    const [visible, hidden] = nodes(panel);
    const asked: Array<{ visibilityProperty?: boolean } | undefined> = [];
    for (const node of [visible, hidden]) {
      Object.defineProperty(node, 'checkVisibility', {
        configurable: true,
        value: (options?: { visibilityProperty?: boolean }) => {
          asked.push(options);
          // Борис спрятан `visibility: hidden`: без вопроса о нём платформа
          // отвечает «видим».
          return node === visible || options?.visibilityProperty !== true;
        },
      });
    }

    expect(resolvePopoverTabTarget(tabKey, panel, visible)).toBe(visible);
    expect(asked.every((options) => options?.visibilityProperty === true)).toBe(true);
  });

  it('skips controls hidden by styles', () => {
    const panel = panelWith(
      '<button type="button">Аня</button>' +
        '<button type="button" style="display: none">Борис</button>',
    );
    const [visible] = nodes(panel);

    expect(resolvePopoverTabTarget(tabKey, panel, visible)).toBe(visible);
    expect(resolvePopoverTabTarget(shiftTabKey, panel, visible)).toBe(visible);
  });

  // В поповере одни надписи: круг сворачивается в саму панель, и фокус с неё
  // не уходит — иначе Tab выбросил бы его на страницу под перехватчиком.
  it('keeps the focus on a panel with nothing tabbable inside', () => {
    const panel = panelWith('<span>Календарь</span>');

    expect(resolvePopoverTabTarget(tabKey, panel, panel)).toBe(panel);
    expect(resolvePopoverTabTarget(shiftTabKey, panel, panel)).toBe(panel);
  });

  it('ignores keys other than Tab', () => {
    const panel = listPanel();
    const [, , last] = nodes(panel);

    expect(resolvePopoverTabTarget({ ...tabKey, key: 'ArrowDown' }, panel, last)).toBeNull();
  });

  // Договорённость кита: обработанное нажатие — не наше. Виджет внутри вправе
  // взять Tab себе, и тогда решение за ним.
  it('skips a Tab already handled inside the panel', () => {
    const panel = listPanel();
    const [, , last] = nodes(panel);

    expect(resolvePopoverTabTarget({ ...tabKey, defaultPrevented: true }, panel, last)).toBeNull();
  });
});
