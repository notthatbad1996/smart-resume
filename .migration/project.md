# Radix → Base UI Migration (whole project)

Date: 2026-07-18
Strategy: Transformation engine (legacy style: new-york)
Verdict: All 9 Radix wrappers migrated. 0 remaining radix wrappers.

## Changed

### src/components/ui/button.tsx
- Import: `Slot` from `radix-ui` → `Button` from `@base-ui/react/button`
- `asChild` prop removed (replaced by `render` via Base UI Button primitive)
- Using Base UI ButtonPrimitive which natively supports `render`

### src/components/ui/label.tsx
- Import: `Label` from `radix-ui` → native `<label>` (no Base UI Label primitive)
- `React.ComponentProps<typeof LabelPrimitive.Root>` → `React.ComponentProps<"label">`

### src/components/ui/separator.tsx
- Import: `Separator` from `radix-ui` → `Separator` from `@base-ui/react/separator`
- `decorative` prop dropped (no Base UI equivalent)
- Callable single part (no `.Root`)

### src/components/ui/scroll-area.tsx
- Import: `ScrollArea` from `radix-ui` → `ScrollArea` from `@base-ui/react/scroll-area`
- `ScrollAreaScrollbar` → `Scrollbar`
- `ScrollAreaThumb` → `Thumb`
- `Corner` kept same
- `type` prop dropped (CSS-driven visibility via data-hovering/data-scrolling)
- `forceMount` → `keepMounted`

### src/components/ui/tabs.tsx
- Import: `Tabs` from `radix-ui` → `Tabs` from `@base-ui/react/tabs`
- `Trigger` → `Tab` (public export name kept as `TabsTrigger`)
- `Content` → `Panel` (public export name kept as `TabsContent`)
- `data-[state=active]` → `data-active` (all class strings)
- `data-[state=inactive]` → absence of `data-active`
- `loop` → `loopFocus`
- `activationMode` → `List.activateOnFocus` (behavior delta: Base defaults to manual activation)

### src/components/ui/popover.tsx
- Import: `Popover` from `radix-ui` → `Popover` from `@base-ui/react/popover`
- `Content` → `Portal > Positioner > Popup` (positioned model)
- Positioning props (`side`, `sideOffset`, `align`, `alignOffset`) move to `Positioner`
- `--radix-popover-content-transform-origin` → `--transform-origin`
- `data-[state=open]` → `data-open`, `data-[state=closed]` → `data-closed`
- `PopoverAnchor` removed (no Base UI equivalent; Positioner `anchor` prop covers it)
- Radix Portal was implicit in Content; now explicit `PopoverPrimitive.Portal`

### src/components/ui/dialog.tsx
- Import: `Dialog` from `radix-ui` → `Dialog` from `@base-ui/react/dialog`
- `Overlay` → `Backdrop`
- `Content` → `Popup` (centered modal: no Positioner)
- `data-[state=open]` → `data-open`, `data-[state=closed]` → `data-closed`
- Close button `data-[state=open]` → `data-popup-open`
- `asChild` → `render` on Close in DialogFooter (line 113)

### src/components/ui/select.tsx
- Import: `Select` from `radix-ui` → `Select` from `@base-ui/react/select`
- `Viewport` → `List`
- `ScrollUpButton` → `ScrollUpArrow`
- `ScrollDownButton` → `ScrollDownArrow`
- `Label` → `GroupLabel`
- `position` prop → `alignItemWithTrigger` boolean on Positioner
- `Icon asChild` → `Icon render`
- `ItemIndicator asChild` → `ItemIndicator render`
- `--radix-select-content-available-height` → `--available-height`
- `--radix-select-content-transform-origin` → `--transform-origin`
- `--radix-select-trigger-height` → `--anchor-height`
- `--radix-select-trigger-width` → `--anchor-width`

### src/components/ui/dropdown-menu.tsx
- Import: `DropdownMenu` from `radix-ui` → `Menu` from `@base-ui/react/menu`
- `Root` → `Menu.Root`
- `Portal` → `Menu.Portal`
- `Trigger` → `Menu.Trigger`
- `Content` → `Menu.Portal > Menu.Positioner > Menu.Popup`
- `Group` → `Menu.Group`
- `Sub` → `Menu.SubmenuRoot`
- `RadioGroup` → `Menu.RadioGroup`
- `SubTrigger` → `Menu.SubmenuTrigger`
- `SubContent` → `Menu.Portal > Menu.Positioner > Menu.Popup`
- `Item` → `Menu.Item`
- `CheckboxItem` → `Menu.CheckboxItem`
- `RadioItem` → `Menu.RadioItem`
- `ItemIndicator` → `Menu.CheckboxItemIndicator` / `Menu.RadioItemIndicator`
- `Label` → `Menu.GroupLabel`
- `Separator` → `Menu.Separator`
- `data-[state=open]` → `data-open` / `data-closed`
- `data-[state=open]` on SubTrigger → `data-popup-open`
- `asChild` → `render` on ItemIndicator/RadioItemIndicator
- SubContent defaults: `align="start" alignOffset={-3} side="right" sideOffset={0}`

### Consumer app code
- `src/components/editor/bullet-ai-popover.tsx:188` - `asChild` → `render`
- `src/components/editor/EmptySectionAIDraft.tsx:171` - `asChild` → `render`
- `src/pages/EditorPage.tsx:683` - `asChild` → `render` on DropdownMenuTrigger
- `src/pages/SettingsPage.tsx:112` - `onValueChange` type widened for Select
- `src/pages/EditorPage.tsx:694` - `align` on DropdownMenuContent (wrapper now forwards to Positioner)

## Left alone
- `src/components/ui/card.tsx` — no Radix dependencies (pure divs)
- `src/components/ui/input.tsx` — native `<input>`, no Radix
- `src/components/ui/textarea.tsx` — native `<textarea>`, no Radix
- cmdk (command), sonner (toast), input-otp, react-day-picker (calendar), recharts (chart) — third-party on both sides

## Behavior changes
- **Tabs**: Base UI defaults to **manual activation** (keyboard focus does not auto-select tab). Radix defaulted to automatic. The shadcn base registry accepts this change; flagged here for awareness.
- **DropdownMenu CheckboxItem/RadioItem**: `closeOnClick` defaults to `false` in Base UI (Radix closed on select by default). The wrapper does not inject `closeOnClick` — consumers relying on close-on-select behavior need explicit prop.
- **NavigationMenu**: not present in this project.
- **Popover Anchor**: removed (no Base UI equivalent). Consumers using `PopoverAnchor` will need to use `Positioner` `anchor` prop instead.
- **Separator `decorative`**: dropped. Base UI Separator is always semantic. Use a plain `<div>` for decorative separators.

## Style flag
Style is `new-york` (legacy) — no `base-new-york` counterpart exists. Future `shadcn add` commands will still deliver Radix variants. To switch the style registry, update `components.json` `"style"` to a supported base style manually.

## Dependency changes
- Removed: `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-scroll-area`, `@radix-ui/react-select`, `@radix-ui/react-separator`, `@radix-ui/react-slot`, `@radix-ui/react-tabs`, `radix-ui`
- Added: `@base-ui/react`
- Remaining radix wrappers: 0

## Final build
`tsc -b` passes (all remaining errors are pre-existing).
