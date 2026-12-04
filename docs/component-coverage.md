# Component coverage

Status values are `implemented`, `native + styled`, `initial`, or `deferred`. “Native + styled” is intentional coverage, not missing custom-element work.

| Family | Surface | Status | Notes |
| --- | --- | --- | --- |
| Tokens, typography, colors, spacing, radius, elevation | CSS variables | implemented | Light/dark/system-ready; OpenAI reference attribution retained |
| Responsive layout, cards, panels, headings, dividers, toolbars | CSS classes | implemented | `.apps-grid` and `.apps-toolbar` adapt at mobile widths |
| Buttons, icon buttons | native `<button>` + Tag Helper | implemented | Variants, disabled state, focus ring |
| Badges, status, avatars | native elements + CSS | implemented | Semantic tone variants |
| Alerts/callouts, empty states | native elements + CSS | implemented | Applications choose `role=status|alert` |
| Loading, skeleton, progress | native `<progress>` + CSS | implemented | Reduced-motion handling |
| Inputs, textarea, number, search, date, select | native controls + CSS | native + styled | Preserves form submission and model binding |
| Checkbox, radio, switch, slider | native controls + CSS | native + styled | Switch uses checkbox with `role=switch` |
| Labels, hints, validation | native labels + CSS | implemented | `aria-invalid` supported |
| Cards, lists, key-value, metrics | native markup + CSS | implemented | Business dashboard exercised |
| Tables, sorting, pagination | native table + custom element | implemented | Sort emits `apps-sort-change`; pagination remains app-controlled |
| Tabs | ARIA markup + custom element | implemented | Arrow/Home/End keys and focus roving |
| Dialogs, drawers, confirmation | native `<dialog>` + trigger element | implemented | Native focus trap/escape; app owns confirmation result |
| Dropdown menus, popovers | Popover API/native markup + CSS | initial | Styled contract; application supplies trigger relationship |
| Toasts | custom element + event API | implemented | Polite/status or alert semantics |
| Accordions | native `<details>` | native + styled | No runtime required |
| Combobox, tag input | native input/datalist | initial | Full ARIA combobox listbox behavior deferred |
| Date range picker | paired native date inputs | initial | Locale-rich calendar popup deferred |
| Tooltips | native title/Popover API | initial | Rich delayed tooltip controller deferred |
| Markdown, code block, images, icons | semantic content | initial | Rendering/sanitization remains application responsibility |
| Expandable table rows | native details-in-cell pattern | initial | Dedicated table controller deferred |
| Transition primitives | CSS/reduced motion | initial | No general animation framework |

The maintained showcase demonstrates the implemented surface in enabled, disabled, loading, error, validation, light/dark, desktop, and mobile states. Exact upstream pixel parity is representative, not comprehensive, because the upstream components are React/CSS-module implementations and several requested business components have no direct upstream counterpart.
