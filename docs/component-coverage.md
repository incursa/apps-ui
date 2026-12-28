# Component coverage

“Native” means the browser supplies the control and its interaction. “Native + styled” adds component-specific styling. Within `.apps-scope`, focus-visible descendants receive a default outline. Composite controls can put the focus ring on a wrapper, as the tag input does.

| Family | Surface | Status | Notes |
| --- | --- | --- | --- |
| Tokens, typography, colors, spacing, radius, elevation | CSS variables | implemented | Sans and monospace stacks, three shadow levels and light/dark colors. Component rules set font sizes and weights. `setAppsTheme("system")` samples the OS preference when called. |
| Responsive layout, cards, panels, headings, dividers, toolbars | CSS classes | implemented | `.apps-grid` and `.apps-toolbar` adapt at mobile widths |
| Buttons, icon buttons | CSS + Web Component + Tag Helper | implemented | Native buttons with form and popover attributes, variants and sizes. Supply an accessible name for icons. The Razor icon helper requires a nonblank label. |
| Badges | CSS + Web Component + Tag Helper | implemented | Pill with neutral, success, warning or danger styling and sm/md/lg sizes |
| Status | CSS | implemented | `.apps-status` styles a label. Authors supply semantics. |
| Avatar | CSS | implemented | `.apps-avatar` is a 2rem circle. Authors supply an image or initials, accessible text and any fallback. |
| Alerts/callouts | CSS + Web Component + Tag Helper | implemented | The helper and element default to `alert` for danger and `status` otherwise, with role override. CSS alone assigns no role. |
| Empty states | CSS + Web Component + Tag Helper | implemented | Centered muted content with no automatic live role |
| Loading, skeleton, progress | native `<progress>` + CSS | implemented | Reduced motion slows spinner and skeleton cycles to three seconds. They still repeat. |
| Inputs, textarea, number, search, date, select | native controls + CSS | native + styled | Preserves form submission and model binding |
| Checkbox, radio, slider | native controls | native | Generic layout, font and scoped focus rules only. Range inputs use the browser track and thumb. Authors provide labels and group names. |
| Switch | checkbox + CSS | native + styled | Use `.apps-switch` and `role="switch"` for checked, hover and disabled presentation. |
| Labels, hints, validation | native labels + CSS | implemented | `aria-invalid` supported |
| Cards, lists, key-value, metrics | native markup + CSS | implemented | Business dashboard exercised |
| Tables, sorting, pagination | native table + custom element | implemented | Use a button in the sortable heading for keyboard access. Sort emits `apps-sort-change`. Applications control pagination. |
| Tabs | ARIA markup + custom element | implemented | Horizontal Left/Right, Home and End move focus and selection. |
| Dialogs, drawers, confirmation | native `<dialog>` + trigger element | implemented | The browser manages modal focus and Escape for `showModal()`. Applications handle confirmation results. |
| Dropdown menus | custom element + native controls | implemented | Arrow Down, Enter or Space on the trigger focuses the first enabled item. Up/Down, Home and End navigate enabled items. Escape or selection returns focus to the trigger. |
| Popovers | Popover API + CSS | implemented | Native auto popovers support light dismiss and Escape. Trigger-relative top/bottom placement and flipping require CSS anchor positioning support. |
| Toasts | custom element + event API | implemented | Polite/status or alert semantics |
| Accordions | native `<details>` | native + styled | No runtime required |
| Combobox | custom element + native input/listbox | implemented | Typing filters. Up/Down highlight an enabled option while focus stays in the input. Enter commits. Escape, Tab or focus exit dismisses. The named input submits its label. |
| Tag input | custom element + native input/hidden controls | implemented | Enter or comma commits a unique tag. Only committed tags produce hidden values for a named component. Backspace on an empty input removes the last tag. |
| Date range picker | custom element + native date inputs | implemented | Keyboard calendar with localized date labels, Monday week start and English navigation hints. Native inputs carry form values and validation. |
| Tooltips | custom element + native target | implemented | Delayed pointer/focus display, Escape dismissal, `aria-describedby` |
| Markdown, code block, images, icons | optional Markdown module, CSS, and custom elements | implemented | Sanitized Markdown, native images and named SVG icons. Copy controls need author-supplied code, button and status markup. Markdown fences render plain code. |
| Expandable table rows | custom element + native table rows | implemented | `aria-expanded`, hidden detail row, bubbling toggle event |
| Transition primitives | CSS | implemented | Fade or slide when motion is allowed. Smooth exits require discrete display and overlay transitions. |

Menus and comboboxes skip items marked `disabled` or `aria-disabled="true"` during arrow navigation and selection. The combobox stores the committed value in the input’s `data-value` and emits `apps-combobox-change`. Editing clears that value. Escape dismisses the topmost open tooltip, menu or listbox first.

The standalone and embedded galleries share the examples for popovers, calendars, rich content, and transitions. The standalone gallery includes additional form and data interactions, and the embedded dashboard exercises customer search and editing.

## Upstream component families

The [pinned upstream inventory](upstream-baseline.md) includes component families outside the business UI scope. A functional equivalent covers the primary interaction or presentation through CSS, native markup, or a custom element. Upstream variants, APIs, and visual details can differ.

| Support | Upstream families | Incursa surface |
| --- | --- | --- |
| Functional equivalent | Alert, Avatar, Badge, Button, Checkbox, CodeBlock, DateRangePicker, EmptyMessage, Icon, Image, Indicator, Input, Markdown, Menu, Popover, RadioGroup, Select, Slider, Switch, TagInput, Textarea, TextLink, Tooltip | Avatar uses CSS. Checkbox, RadioGroup and Slider rely on native browser controls. Markdown is an optional module. The indicator family uses a spinner and native progress. |
| Partial | DatePicker, SelectControl, Transition | Native single-date inputs, styled native select, and fade/slide utilities. The standalone upstream date picker, select trigger variants, and general layout transitions have additional behavior. |
| Application-provided | SegmentedControl, ShimmerText | Applications can style native radio groups for segmented selection. The CSS skeleton covers loading placeholders. |
| Framework-specific | AppsSDKUIProvider | Applications configure theming through CSS or `setAppsTheme` and manage navigation with their own links. |
