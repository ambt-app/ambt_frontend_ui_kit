import { describe, expect, it } from 'vitest';
import {
  isSameMenuAnchor,
  MENU_ANCHOR_GAP,
  MENU_POINT_GAP,
  MENU_TOOLBAR_ANCHOR_GAP,
  MENU_TOOLBAR_WIDE_WIDTH,
  MENU_TOOLBAR_WIDTH,
  MENU_VIEWPORT_MARGIN,
  MENU_WIDTH,
  pinMenuPlan,
  planMenuPosition,
  readMenuAnchorRect,
  rememberMenuAnchorRect,
  resolveMenuPanelStyle,
} from '../logic';

const viewport = { width: 1280, height: 800 };

/** Кнопка «⋯» 22×22 (прототип :487). */
const dots = (top: number, right: number) => ({
  top,
  bottom: top + 22,
  left: right - 22,
  right,
});

const point = (x: number, y: number) => readMenuAnchorRect({ x, y });

describe('planMenuPosition', () => {
  it('uses the prototype numbers', () => {
    // :801 и :2206 — ширина; :2208 — зазор; :2217 — без зазора; :2207 — отступ.
    expect(MENU_WIDTH).toBe(236);
    expect(MENU_ANCHOR_GAP).toBe(4);
    expect(MENU_POINT_GAP).toBe(0);
    expect(MENU_VIEWPORT_MARGIN).toBe(8);
  });

  describe('от якоря (прототип :2207–2208)', () => {
    // `l = r.right − W`, `t = r.bottom + 4`.
    it('puts the right edge on the anchor right edge, 4px below it', () => {
      const plan = planMenuPosition({
        rect: dots(100, 422),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });

      expect(plan.left).toBe(422 - 236);
      expect(plan.top).toBe(122 + 4);
      expect(plan.width).toBe(236);
      expect(plan.placement).toBe('bottom');
    });

    // `max(8, …)`: у левого края окна панель не уходит за него.
    it('clamps to 8px from the left edge', () => {
      const plan = planMenuPosition({
        rect: dots(100, 100),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });

      expect(plan.left).toBe(8);
    });

    // `min(…, vw − W − 8)`: у правого края — 8 от него.
    it('clamps to 8px from the right edge', () => {
      const plan = planMenuPosition({
        rect: dots(100, 1280),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });

      expect(plan.left).toBe(1280 - 236 - 8);
    });

    // `r.bottom + 4 + H > vh ? max(8, r.top − 4 − H)`: низ панели на 4 выше якоря.
    it('flips above the anchor when it does not fit below', () => {
      const plan = planMenuPosition({
        rect: dots(678, 422),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });

      expect(plan.placement).toBe('top');
      expect(plan.top).toBe(678 - 4 - 250);
      // Держится за нижнюю кромку: 800 − (678 − 4).
      expect(plan.bottom).toBe(800 - 674);
    });

    // Сверху места тоже нет — верх на 8 от края, панель наезжает на якорь.
    it('keeps the top 8px from the edge when it does not fit above either', () => {
      const plan = planMenuPosition({
        rect: dots(200, 422),
        fromPoint: false,
        viewport: { width: 1280, height: 400 },
        contentHeight: 250,
      });

      expect(plan.placement).toBe('top');
      expect(plan.top).toBe(8);
    });

    // Отступление (ADR-032 р.3): отступ 8 держится и снизу. 538 + 4 + 250 = 792 —
    // ровно до отступа, панель внизу; на пиксель ниже — уже вверх. Прототип
    // (`> vh`) перевернул бы только с 547.
    it('keeps the 8px margin at the bottom edge too', () => {
      const fits = planMenuPosition({
        rect: dots(516, 422),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });
      const overflows = planMenuPosition({
        rect: dots(517, 422),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });

      expect(fits.placement).toBe('bottom');
      expect(overflows.placement).toBe('top');
    });

    // Панель выше окна: верх и низ на отступах, остальное — в прокрутку.
    it('caps a panel taller than the window and scrolls it', () => {
      const plan = planMenuPosition({
        rect: dots(100, 422),
        fromPoint: false,
        viewport,
        contentHeight: 1000,
      });

      expect(plan.maxHeight).toBe(800 - 16);
      expect(plan.top).toBe(8);
      expect(plan.bottom).toBe(8);
    });
  });

  // «Ещё ▾» в шапке доски (прототип :450): `min-width:210px`, `top:calc(100% + 6px)`,
  // `right:0` — правый край по кнопке. Фильтр исполнителя (:440) — тот же зазор.
  describe('облик toolbar (прототип :450, :440)', () => {
    it('uses the prototype numbers', () => {
      expect(MENU_TOOLBAR_WIDTH).toBe(210);
      expect(MENU_TOOLBAR_ANCHOR_GAP).toBe(6);
    });

    /** Кнопка «Ещё ▾» 36px высотой в шапке доски. */
    const more = { top: 60, bottom: 96, left: 1180, right: 1256 };

    // 210 у :450 — ширина содержимого (`box-sizing` не задан): поля 6 + 6 и
    // рамка 1 + 1 снаружи, панель 224. Правый край — по кнопке.
    it('puts the right edge on the button, 6px below it, 210px of content wide', () => {
      const plan = planMenuPosition({
        rect: more,
        fromPoint: false,
        variant: 'toolbar',
        panelInset: 6 + 6 + 1 + 1,
        viewport,
        contentHeight: 190,
      });

      expect(plan.left).toBe(1256 - 224);
      expect(plan.top).toBe(96 + 6);
      expect(plan.width).toBe(224);
      expect(plan.placement).toBe('bottom');
    });

    // Рамка --bw 2px у Бетона: у прототипа панель 226, и у роли так же.
    it('adds the thicker border of a stylistic to the content width', () => {
      const plan = planMenuPosition({
        rect: more,
        fromPoint: false,
        variant: 'toolbar',
        panelInset: 6 + 6 + 2 + 2,
        viewport,
        contentHeight: 190,
      });

      expect(plan.width).toBe(226);
      expect(plan.left).toBe(1256 - 226);
    });

    // 236 у :801 — уже внешняя (`box-sizing:border-box`): поля и рамка не в счёт.
    it('keeps the context panel 236 outside whatever the panel inset', () => {
      const plan = planMenuPosition({
        rect: dots(100, 422),
        fromPoint: false,
        panelInset: 14,
        viewport,
        contentHeight: 250,
      });

      expect(plan.width).toBe(236);
    });

    // CH-10.5.3: «⋯» шапки списка чата — 260 снаружи (`box-sizing:border-box`), зазор 6,
    // правый край по кнопке. Ширина внешняя: поля и рамка (panelInset) её не раздувают.
    describe('облик toolbar-wide (кадр CH-10.5.3)', () => {
      it('uses the frame numbers', () => {
        expect(MENU_TOOLBAR_WIDE_WIDTH).toBe(260);
      });

      it('puts the right edge on the button, 6px below it, 260px outside', () => {
        const plan = planMenuPosition({
          rect: more,
          fromPoint: false,
          variant: 'toolbar-wide',
          viewport,
          contentHeight: 90,
        });

        expect(plan.width).toBe(260);
        expect(plan.left).toBe(1256 - 260);
        expect(plan.top).toBe(96 + 6);
        expect(plan.placement).toBe('bottom');
      });

      it('keeps 260 whatever the panel inset', () => {
        for (const panelInset of [0, 14, 16]) {
          expect(
            planMenuPosition({
              rect: more,
              fromPoint: false,
              variant: 'toolbar-wide',
              panelInset,
              viewport,
              contentHeight: 90,
            }).width,
          ).toBe(260);
        }
      });

      it('clamps to 8px from the window edge and keeps no gap at a point', () => {
        const clamped = planMenuPosition({
          rect: { top: 60, bottom: 96, left: 0, right: 90 },
          fromPoint: false,
          variant: 'toolbar-wide',
          viewport,
          contentHeight: 90,
        });
        const atPoint = planMenuPosition({
          rect: point(500, 300),
          fromPoint: true,
          variant: 'toolbar-wide',
          viewport,
          contentHeight: 90,
        });

        expect(clamped.left).toBe(8);
        expect(atPoint.top).toBe(300);
        expect(atPoint.width).toBe(260);
      });
    });

    // AMBT-686: align 'start' — левый край панели по левому краю якоря (кадр CH-10.5.3: «⋯» шапки
    // списка стоит у левого края списка и растёт вправо, а не уходит влево на рейл).
    describe('выравнивание align (AMBT-686)', () => {
      const header = { top: 60, bottom: 96, left: 212, right: 600 };

      it('puts the right edge on the anchor by default and with align end', () => {
        const input = {
          rect: more,
          fromPoint: false,
          variant: 'toolbar-wide' as const,
          viewport,
          contentHeight: 90,
        };

        expect(planMenuPosition(input).left).toBe(1256 - 260);
        expect(planMenuPosition({ ...input, align: 'end' }).left).toBe(1256 - 260);
      });

      it('puts the left edge on the anchor with align start and keeps width and gap', () => {
        const plan = planMenuPosition({
          rect: header,
          fromPoint: false,
          variant: 'toolbar-wide',
          align: 'start',
          viewport,
          contentHeight: 90,
        });

        expect(plan.left).toBe(212);
        expect(plan.width).toBe(260);
        expect(plan.top).toBe(96 + 6);
      });

      it('still clamps a start-aligned panel to 8px from the right window edge', () => {
        const plan = planMenuPosition({
          rect: more,
          fromPoint: false,
          variant: 'toolbar-wide',
          align: 'start',
          viewport,
          contentHeight: 90,
        });

        expect(plan.left).toBe(1280 - 8 - 260);
      });

      it('ignores align at a point: the left edge is always at x', () => {
        const input = {
          rect: point(500, 300),
          fromPoint: true,
          variant: 'toolbar-wide' as const,
          viewport,
          contentHeight: 90,
        };

        expect(planMenuPosition({ ...input, align: 'end' }).left).toBe(500);
        expect(planMenuPosition({ ...input, align: 'start' }).left).toBe(500);
      });
    });

    // Отступ от окна — правило роли, общее для обликов (у :450 прижима нет).
    it('clamps to 8px from the window edge like the context panel', () => {
      const plan = planMenuPosition({
        rect: { top: 60, bottom: 96, left: 0, right: 90 },
        fromPoint: false,
        variant: 'toolbar',
        viewport,
        contentHeight: 190,
      });

      expect(plan.left).toBe(8);
    });

    // У точки зазора нет при любом облике (:2217).
    it('keeps no gap at a point', () => {
      const plan = planMenuPosition({
        rect: point(500, 300),
        fromPoint: true,
        variant: 'toolbar',
        panelInset: 14,
        viewport,
        contentHeight: 190,
      });

      expect(plan.top).toBe(300);
      expect(plan.width).toBe(224);
    });
  });

  describe('от точки (прототип :2216–2217)', () => {
    // `l = clientX`, `t = clientY` — без зазора.
    it('puts the top-left corner at the point', () => {
      const plan = planMenuPosition({
        rect: point(500, 300),
        fromPoint: true,
        viewport,
        contentHeight: 250,
      });

      expect(plan.left).toBe(500);
      expect(plan.top).toBe(300);
      expect(plan.placement).toBe('bottom');
    });

    // Влево не отражается: у правого края — на `vw − W − 8`.
    it('clamps to 8px from the right edge instead of mirroring', () => {
      const plan = planMenuPosition({
        rect: point(1200, 300),
        fromPoint: true,
        viewport,
        contentHeight: 250,
      });

      expect(plan.left).toBe(1280 - 236 - 8);
    });

    it('clamps to 8px from the left edge', () => {
      const plan = planMenuPosition({
        rect: point(2, 300),
        fromPoint: true,
        viewport,
        contentHeight: 250,
      });

      expect(plan.left).toBe(8);
    });

    // `clientY + H > vh ? max(8, clientY − H)`: низ панели на уровне курсора.
    it('puts the bottom edge at the point when it does not fit below', () => {
      const plan = planMenuPosition({
        rect: point(500, 700),
        fromPoint: true,
        viewport,
        contentHeight: 250,
      });

      expect(plan.placement).toBe('top');
      expect(plan.top).toBe(700 - 250);
      expect(plan.bottom).toBe(800 - 700);
    });

    it('does not rise above 8px from the top edge', () => {
      const plan = planMenuPosition({
        rect: point(500, 200),
        fromPoint: true,
        viewport: { width: 1280, height: 400 },
        contentHeight: 250,
      });

      expect(plan.placement).toBe('top');
      expect(plan.top).toBe(8);
    });

    // Окно уже панели с отступами: ширина ужимается, левый край — на отступе.
    it('narrows the panel in a window narrower than 236 + 16', () => {
      const plan = planMenuPosition({
        rect: point(100, 100),
        fromPoint: true,
        viewport: { width: 200, height: 800 },
        contentHeight: 250,
      });

      expect(plan.width).toBe(200 - 16);
      expect(plan.left).toBe(8);
    });
  });

  // Прототип :2368–2369: подменю меняет содержимое, `l` и `t` остаются.
  describe('перемер того же открытия (pin)', () => {
    const source = { x: 500, y: 600 };
    const rect = point(source.x, source.y);

    // Меню задачи 254px от курсора на 600 вниз не влезает — вверх, 346–600.
    // Подменю колонок 182px вниз бы влезло (600 + 182 ≤ 792), но сторона
    // остаётся: шапка с «‹» на 346, под курсором.
    it('keeps the side and the top when the submenu is shorter', () => {
      const opened = planMenuPosition({ rect, fromPoint: true, viewport, contentHeight: 254 });
      expect(opened.placement).toBe('top');
      expect(opened.top).toBe(346);

      const submenu = planMenuPosition({
        rect,
        fromPoint: true,
        viewport,
        contentHeight: 182,
        pin: pinMenuPlan(source, rect, opened),
      });

      expect(submenu.placement).toBe('top');
      expect(submenu.top).toBe(346);
      expect(submenu.bottom).toBe(800 - 346 - 182);
    });

    // Вниз от 300 меню 250px, подменю 520px до отступа не достаёт — сдвиг вверх
    // ровно на выход за край (300 + 520 − 792 = 28), а не переворот над курсором.
    it('shifts up by the overflow instead of flipping when the submenu is taller', () => {
      const from = point(500, 300);
      const opened = planMenuPosition({
        rect: from,
        fromPoint: true,
        viewport,
        contentHeight: 250,
      });
      expect(opened.placement).toBe('bottom');

      const submenu = planMenuPosition({
        rect: from,
        fromPoint: true,
        viewport,
        contentHeight: 520,
        pin: pinMenuPlan({ x: 500, y: 300 }, from, opened),
      });

      expect(submenu.placement).toBe('bottom');
      expect(submenu.top).toBe(792 - 520);
    });

    // Выше окна — на верхнем отступе, остальное в прокрутку.
    it('caps a submenu taller than the window', () => {
      const opened = planMenuPosition({ rect, fromPoint: true, viewport, contentHeight: 254 });

      const submenu = planMenuPosition({
        rect,
        fromPoint: true,
        viewport,
        contentHeight: 1000,
        pin: pinMenuPlan(source, rect, opened),
      });

      expect(submenu.top).toBe(8);
      expect(submenu.maxHeight).toBe(784);
      expect(submenu.bottom).toBe(8);
    });

    // Якорь сдвинулся (перерисовка доски без прокрутки) — панель едет за ним:
    // держится смещение от источника, а не число в окне.
    it('follows the anchor that moved by keeping the offset', () => {
      const opened = planMenuPosition({
        rect: dots(100, 422),
        fromPoint: false,
        viewport,
        contentHeight: 250,
      });
      const anchor = document.createElement('button');

      const moved = planMenuPosition({
        rect: dots(140, 422),
        fromPoint: false,
        viewport,
        contentHeight: 182,
        pin: pinMenuPlan(anchor, dots(100, 422), opened),
      });

      expect(moved.top).toBe(162 + 4);
    });
  });

  // Ревью «поведение», 1: снятый с документа якорь отдаёт нули — берётся
  // последний прямоугольник того же якоря.
  describe('readMenuAnchorRect', () => {
    const makeButton = (top: number, right: number): HTMLButtonElement => {
      const button = document.createElement('button');
      button.getBoundingClientRect = () =>
        (button.isConnected
          ? { ...dots(top, right), width: 22, height: 22 }
          : { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }) as DOMRect;
      document.body.append(button);
      return button;
    };

    it('falls back to the remembered rect of a detached anchor', () => {
      const button = makeButton(100, 422);
      const memory = rememberMenuAnchorRect(button, null);
      expect(memory.rect).toStrictEqual(dots(100, 422));

      button.remove();

      expect(readMenuAnchorRect(button, memory)).toStrictEqual(dots(100, 422));
      expect(rememberMenuAnchorRect(button, memory).rect).toStrictEqual(dots(100, 422));
      // Чужая память не годится, без памяти — честные нули.
      expect(readMenuAnchorRect(button, { source: makeButton(1, 2), rect: dots(1, 2) }).top).toBe(
        0,
      );
      expect(readMenuAnchorRect(button).top).toBe(0);
    });

    // AMBT-686: alignTo — левый и правый край у блока, верх и низ остаются у якоря.
    describe('alignTo', () => {
      const makeBlock = (left: number, right: number): HTMLDivElement => {
        const block = document.createElement('div');
        block.getBoundingClientRect = () =>
          (block.isConnected
            ? { top: 10, bottom: 300, left, right, width: right - left, height: 290 }
            : { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }) as DOMRect;
        document.body.append(block);
        return block;
      };

      it('takes the horizontal edges from the block and the vertical ones from the anchor', () => {
        const button = makeButton(100, 422);

        expect(readMenuAnchorRect(button, null, makeBlock(212, 600))).toStrictEqual({
          top: 100,
          bottom: 122,
          left: 212,
          right: 600,
        });
      });

      it('reads the anchor alone without the block or with a detached one', () => {
        const button = makeButton(100, 422);
        const block = makeBlock(212, 600);
        block.remove();

        expect(readMenuAnchorRect(button, null, null)).toStrictEqual(dots(100, 422));
        expect(readMenuAnchorRect(button, null, block)).toStrictEqual(dots(100, 422));
      });

      it('ignores the block at a point and remembers the rect with the block edges', () => {
        const block = makeBlock(212, 600);

        expect(readMenuAnchorRect({ x: 5, y: 7 }, null, block)).toStrictEqual({
          top: 7,
          bottom: 7,
          left: 5,
          right: 5,
        });
        const button = makeButton(100, 422);
        expect(rememberMenuAnchorRect(button, null, block).rect.left).toBe(212);
      });
    });

    it('reads a connected anchor afresh', () => {
      const button = makeButton(100, 422);

      expect(readMenuAnchorRect(button, { source: button, rect: dots(1, 2) })).toStrictEqual(
        dots(100, 422),
      );
    });
  });

  describe('isSameMenuAnchor', () => {
    it('compares points by coordinates and elements by identity', () => {
      const a = document.createElement('button');
      const b = document.createElement('button');

      expect(isSameMenuAnchor({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true);
      expect(isSameMenuAnchor({ x: 1, y: 2 }, { x: 1, y: 3 })).toBe(false);
      expect(isSameMenuAnchor(a, a)).toBe(true);
      expect(isSameMenuAnchor(a, b)).toBe(false);
      expect(isSameMenuAnchor(a, { x: 0, y: 0 })).toBe(false);
    });
  });

  // Верх неподвижен (`top:{{ cmT }}`, :801) — стиль всегда от верхнего края.
  describe('resolveMenuPanelStyle', () => {
    it('anchors a flipped panel by its top edge', () => {
      const plan = planMenuPosition({
        rect: point(500, 700),
        fromPoint: true,
        viewport,
        contentHeight: 250,
      });

      expect(plan.placement).toBe('top');
      expect(resolveMenuPanelStyle(plan)).toStrictEqual({
        left: '500px',
        top: '450px',
        width: '236px',
        maxHeight: '784px',
      });
      expect(resolveMenuPanelStyle(null)).toStrictEqual({ visibility: 'hidden' });
    });
  });
});
