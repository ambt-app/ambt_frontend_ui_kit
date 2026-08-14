## Building with this design system

**This system is dark-only.** There is no light theme and no theme switch. The grey
ramp is inverted: `--gray-0` (`#0e0e1a`) is the darkest and `--gray-900` (`#f5f5f7`)
the lightest. Components are drawn for dark surfaces — put one behind them or they
will look broken (the `ghost` button, for instance, is near-invisible on white).

### Root surface — do this first

Every screen must sit on the system background. Set both properties on your root:

```jsx
<div style={{ background: 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font-sans)' }}>
  {/* your screen */}
</div>
```

`window.AmbtUiKit.DsSurface` does exactly this and nothing else. It is **preview
scaffolding for these cards, not part of the npm package** — prefer the plain root
element above so the code maps 1:1 onto `@ambt-app/ui-kit`. There is no theme or
i18n context provider in this system; components read no React context except
`Toast`, so no other wrapper is required.

### Styling idiom: CSS custom properties

There are **no utility classes** here — no `bg-*`, no `p-4`, nothing Tailwind-like.
Component internals use BEM classes under an `ambt-` prefix (`ambt-button`,
`ambt-button--primary`, `ambt-button__icon`). Those are owned by the components:
never hand-write, override, or invent one. Style the component through its **props**,
and style **your own layout** with the `var(--*)` tokens below.

**There is no spacing scale.** The only `--*-gap`/`--*-inset` tokens are scrollbar
internals. Use plain `px`/`rem` for margins, padding, and grid gaps.

| Family | Real token names |
|---|---|
| Surfaces | `--bg`, `--surface`, `--surface-raised`, `--bg-subtle`, `--bg-muted` |
| Text | `--text`, `--text-secondary`, `--text-tertiary`, `--text-on-color`, `--muted` |
| Borders | `--border`, `--border-hover`, `--border-strong`, `--border-focus`, `--border-error` |
| Accents | `--accent`, `--danger` |
| Radius | `--radius` (8px), `--radius-lg` (16px) |
| Shadows | `--shadow-subtle`, `--shadow-card`, `--shadow-modal`, `--shadow-overlay`, `--shadow-focus-ring` |
| Type | `--font-sans`, `--font-size-12` … `--font-size-32`, `--font-weight-regular\|medium\|semibold\|bold` |

Raw palette steps (`--brand-500`, `--gray-300`, `--red-500`, `--green-500`,
`--yellow-500`, `--blue-500`, each `0…900`) exist, but prefer the semantic names
above — they are what the system re-themes through.

Inter is loaded from Google Fonts by `styles.css`. If the font does not load, every
surface silently falls back to a system sans.

### Components

Ten components, all under `components/ui/`: `Badge`, `Button`, `Card`, `Checkbox`,
`Chip`, `Input`, `MobileHeader`, `Select`, `Text`, `Toast`. Each accepts
`className`, `id`, and `style` alongside its own props.

- **`Text` is the typography primitive.** Don't set `font-size` by hand — use
  `variant`: `heading-display`, `heading-h1|h2|h3`, `subtitle`, `subtitle-bold`,
  `subtitle-medium`, `body-large`, `body-large-medium`, `body-regular`,
  `body-medium`, `body-small`, `caption`, `label-medium|regular|small`, `link`,
  `link-small`, `nav`, `button`, `badge`. `as` picks the tag.
- **`Toast` is the one stateful piece.** Render `<ToastProvider labels={…} />` once
  near your root, then fire notifications imperatively with
  `toast.show({ type, title, description })`. `labels` is required and carries the
  a11y strings: `regionLabel`, `defaultTitle`, `close`, `expand`, `collapse`.
  `ToastViewport` is exported if you need to place the stack yourself.
- **`Button`** takes `variant` (`primary|secondary|ghost|error`), `size`
  (`small|normal|large`), plus `icon`/`iconPosition`/`iconOnly`, `loading`,
  `active`. Passing `to` renders a react-router `Link` styled as a button.
- **Icons** — 20 components from `@ambt-app/icons`, merged onto the same global.
  Pass them to `icon` props rather than inlining SVG. The full set is:
  `ArrowIcon`, `CheckIcon`, `CloseIcon`, `EditIcon`, `EyeIcon`, `GithubIcon`,
  `GlowIcon`, `GoogleIcon`, `HomeIcon`, `InfoIcon`, `LinkIcon`, `LogOutIcon`,
  `MarkIcon`, `MenuIcon`, `OrganizationIcon`, `PlusIcon`, `SearchIcon`,
  `SystemSettingsIcon`, `UserIcon`, `WarningIcon`. There is no other icon —
  if you need one outside this list, compose from these or inline your own SVG.

### Where the truth lives

Read `styles.css` and what it `@import`s (it pulls in the tokens and the compiled
component CSS) before styling anything. For a component's exact API read
`components/ui/<Name>/<Name>.d.ts`, and `components/ui/<Name>/<Name>.prompt.md`
for worked examples.

### Idiomatic example

```jsx
const { Card, Text, Button, Badge } = window.AmbtUiKit;

<div style={{ background: 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font-sans)', padding: 24 }}>
  <Card title="Личные данные" actions={<Button variant="ghost" size="small">Редактировать</Button>}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <Text variant="body-regular">Профиль подтверждён</Text>
      <Badge status="success">Success</Badge>
    </div>
  </Card>
</div>
```
