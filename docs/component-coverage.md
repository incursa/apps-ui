# Component coverage

Status values are `implemented`, `native + styled`, `initial`, or `deferred`. “Native + styled” is intentional coverage, not missing custom-element work.

| Family | Surface | Status | Notes |
| --- | --- | --- | --- |
| Tokens, typography, colors, spacing, radius, elevation | CSS variables | implemented | Light/dark/system-ready; OpenAI reference attribution retained |
| Responsive layout, cards, panels, headings, dividers, toolbars | CSS classes | implemented | `.apps-grid` and `.apps-toolbar` adapt at mobile widths |
| Buttons, icon buttons | CSS + Web Component + Tag Helper | implemented | Web Component upgrades to native light-DOM button; forms, variants, sizes, disabled state, focus ring |
| Badges, status, avatars | CSS + Web Component + Tag Helper | implemented | Semantic tone variants |
| Alerts/callouts, empty states | CSS + Web Component + Tag Helper | implemented | Accessible status/alert defaults with role override |
| Loading, skeleton, progress | native `<progress>` + CSS | implemented | Reduced-motion handling |
| Inputs, textarea, number, search, date, select | native controls + CSS | native + styled | Preserves form submission and model binding |
| Checkbox, radio, switch, slider | native controls + CSS | native + styled | Switch uses checkbox with `role=switch` |
| Labels, hints, validation | native labels + CSS | implemented | `aria-invalid` supported |
| Cards, lists, key-value, metrics | native markup + CSS | implemented | Business dashboard exercised |
| Tables, sorting, pagination | native table + custom element | implemented | Sort emits `apps-sort-change`; pagination remains app-controlled |
| Tabs | ARIA markup + custom element | implemented | Arrow/Home/End keys and focus roving |
| Dialogs, drawers, confirmation | native `<dialog>` + trigger element | implemented | Native focus trap/escape; app owns confirmation result |
| Dropdown menus | custom element + native controls | implemented | Standard events; Arrow/Home/End/Escape keyboard behavior |
| Popovers | Popover API + CSS | implemented | Native trigger, light dismiss, Escape, and top/bottom placement with automatic flipping |
| Toasts | custom element + event API | implemented | Polite/status or alert semantics |
| Accordions | native `<details>` | native + styled | No runtime required |
| Combobox | custom element + native input/listbox | implemented | Filtering, active descendant, Arrow/Enter/Escape, change event |
| Tag input | custom element + native input/hidden controls | implemented | Enter/comma creation, Backspace/removal, duplicate prevention, form participation |
| Date range picker | custom element + native date inputs | implemented | Shared localized calendar, keyboard selection, range validation, and native form values |
| Tooltips | custom element + native target | implemented | Delayed pointer/focus display, Escape dismissal, `aria-describedby` |
| Markdown, code block, images, icons | optional Markdown module, CSS, and custom elements | implemented | Sanitized Markdown, semantic code with copy, native images with captions, and named SVG icons |
| Expandable table rows | custom element + native table rows | implemented | `aria-expanded`, hidden detail row, bubbling toggle event |
| Transition primitives | CSS | implemented | Fade or slide on reveal and dismissal, with reduced motion support |

The standalone and embedded galleries share the examples for popovers, calendars, rich content, and transitions. The standalone gallery includes additional form and data interactions, and the embedded dashboard exercises customer search and editing.

## Upstream component families

The [pinned upstream inventory](upstream-baseline.md) includes component families outside the business UI scope. A functional equivalent covers the primary interaction or presentation through CSS, native markup, or a custom element. Upstream variants, APIs, and visual details can differ.

| Support | Upstream families | Incursa surface |
| --- | --- | --- |
| Functional equivalent | Alert, Avatar, Badge, Button, Checkbox, CodeBlock, DateRangePicker, EmptyMessage, Icon, Image, Indicator, Input, Markdown, Menu, Popover, RadioGroup, Select, Slider, Switch, TagInput, Textarea, TextLink, Tooltip | Native controls and styles or custom elements. Markdown is an optional module. The indicator family uses a spinner and native progress. |
| Partial | DatePicker, SelectControl, Transition | Native single-date inputs, styled native select, and fade/slide utilities. The standalone upstream date picker, select trigger variants, and general layout transitions have additional behavior. |
| Application-provided | SegmentedControl, ShimmerText | Applications can style native radio groups for segmented selection. The CSS skeleton covers loading placeholders. |
| Framework-specific | AppsSDKUIProvider | Applications configure theming through CSS or `setAppsTheme` and manage navigation with their own links. |
