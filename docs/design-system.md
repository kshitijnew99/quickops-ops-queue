# QuickOps Careers style applied to Operations Queue

## Context and goals

Use the supplied QuickOps Careers foundations to make the operational queue consistent, readable, and keyboard accessible. The existing surface is an operations application, not a documentation site; the supplied low-confidence surface inference is not adopted. The reference density (11 buttons, 4 links, 4 cards, 4 navigation items, 2 lists, 1 input) describes the extracted reference and is not a requirement to add unrelated controls to this application.

## Design tokens and foundations

`app/globals.css` is the token source. Components must use semantic custom properties for colors, spacing, typography, radii, and motion. Manrope is bundled locally at weights 400–800. Base text must use `--font-md` with `--line-base` (14px / 21.7px); supporting text must be at least `--font-xs` (13px). Headings must use the supplied scale up to `--font-3xl`.

| Role | Tokens |
| --- | --- |
| Text | `--text-primary`, `--text-secondary`, `--text-tertiary`, `--text-inverse` |
| Surfaces | `--surface-base`, `--surface-muted`, `--surface-raised`, `--surface-strong` |
| Controls | `--border-control`, `--border-hover`, `--action-bg`, `--action-text`, `--action-hover`, `--action-active` |
| Focus and brand | `--focus`, `--brand`, `--selected-bg` |
| Feedback | `--success-*`, `--warning-*`, `--error-*`, `--info-*` |
| Spacing | `--space-1` through `--space-8`; `--gap`, `--pad`, `--section`, `--page` are multiples of that scale |
| Shape and motion | `--radius-xs/sm/md/lg`; `--duration-instant/fast` |

The supplied inverse text color must not be used on the white primary button: `--action-text` provides sufficient contrast. Component boundaries that identify inputs must use `--border-control`; decorative card borders should use `--border-subtle`. Status colors extend the supplied neutral palette and must retain text labels.

## Component-level rules

All components must define state applicability. Static cards, headings, labels, and badges must not become focusable solely to demonstrate hover, focus, active, or disabled states; those states are not applicable to noninteractive content.

| Family and anatomy | Default / hover / active | Focus / disabled / loading / error |
| --- | --- | --- |
| Buttons: label, optional decorative icon | Primary uses action tokens and `--radius-sm`; hover/active use corresponding action tokens. Text actions retain descriptive labels. | Focus must show the focus ring. Disabled must use disabled surface and secondary text. Pending mutations must disable both actions. Only the active button must show its progress and completion label. Failures must appear in the alert without removing retry access. |
| Inputs/selects: associated label, control, optional hint/error | Raised surface, control border, `--font-md`, `--space-6/8` padding; hover changes border; active editing retains native selection and caret. | Focus must show a ring (search uses its visible wrapper ring). Disabled must use disabled tokens. The form must expose `aria-busy`; errors must use `aria-invalid` and associated field messages. |
| Queue: heading, controls, table, footer | Rows should highlight with the raised surface on hover. Long titles must wrap; IDs retain their full value as a title. | The scroll region must be keyboard focusable and labeled. Loading must announce queue loading; empty filters must provide Clear filters; fetch failures must expose Refresh queue. Row active/disabled states are not applicable. |
| Cards: label, value, optional progress | Muted surface, subtle border, `--radius-lg`, scale-based padding. Static cards must not imply clickability. | Loading metrics must show a placeholder; the team must show loading text. Data errors must appear in the shared alert. Interactive states are not applicable. |
| Notices and badges: text plus optional action | Status text must remain visible independently of color; notices use matching semantic surfaces. | Success must use `role=status`; errors must use `role=alert`. Any notice action must follow button states. Other interaction states are not applicable. |
| Skip link / navigation context | The skip link becomes visible on focus; hover/active use text/focus tokens. Breadcrumb text remains noninteractive because there are no other app destinations. | Enter must move focus to main content. Disabled/loading/error are not applicable to this local anchor. |

Buttons must support Enter and Space, inputs/selects must retain native keyboard editing, and Tab/Shift+Tab must follow visual order without trapping focus. Pointer clicks and touch taps must trigger the same actions as keyboard activation. Interactive controls must have at least 44px height. The table must support touch scrolling and keyboard arrow scrolling when focused.

At widths below 1100px, the sidebar must move below the queue. Below 700px, the team must stack, metrics must use two columns, and the request form must remain full width. The queue table must scroll within its labeled panel; the document must not overflow horizontally at 320px. Mobile form text should use `--font-lg` to avoid automatic zoom. Reduced-motion preference must disable transitions and smooth programmatic scrolling.

### Queue feedback

The app adapts the free `number-pop-in`, `text-states-swap`, `success-check`, `toast`, and `skeleton-reveal` recipes from transitions-dev in `app/feedback.tsx` and `app/feedback.css`. Changes to workload must animate the fill of each capacity bar while its numeric value updates immediately. Reduced motion must keep all labels and values available without animation.

Success notifications disappear after 5.5 seconds and pause on hover or focus. Errors must stay visible until dismissed or resolved. If the server saves work but the next read fails, the user must be able to refresh without submitting the change again.

## Accessibility requirements and acceptance criteria

Target: WCAG 2.2 AA. These checks are targeted coverage, not a claim of a complete conformance audit.

| Check | Pass criterion |
| --- | --- |
| Text contrast | Every enabled text/status token pair must reach 4.5:1; large text must reach 3:1. |
| Controls and focus | Control borders and focus rings must reach 3:1 against adjacent surfaces; focused controls must remain visible. |
| Keyboard | Tab must reach the skip link, buttons, filters, scroll region, and form; Enter/Space must activate buttons; no trap is permitted. |
| Names and errors | Each form control must have an accessible name; validation messages must be associated with the field; success/error notices must expose their live-region roles. |
| Responsive | At 320px and 390px, the document must not horizontally overflow; the table must remain internally scrollable. At desktop width the main actions must remain visible. |
| Motion | Under reduced motion, transitions must be disabled and New request must focus without smooth scrolling. |
| Content resilience | A 120-character title must wrap without covering adjacent content; empty search must expose a recoverable state. |

## Content and tone standards

Actions must name their outcome: “Run assignment”, “Add to queue”, “Refresh queue”, “Clear filters”. Errors must state the correction, such as “Use a title between 3 and 120 characters.” Status should state counts and next steps. Avoid “Click here”, icon-only actions, or technical database terminology in the product flow.

## Anti-patterns and migration notes

Components must not use raw hex colors, tiny helper text, opacity to hide disabled labels, removed focus indicators without a visible replacement, or color-only status. Static cards must not have misleading pointer cursors. Teams should extend semantic tokens instead of adding local visual exceptions. The previous light palette and sub-13px typography are replaced. No assignment algorithm, API route, or database schema changes are needed for this migration.

## QA checklist

- [ ] Token text pairs must pass contrast checks.
- [ ] Manrope must load from the local app, with no external font request.
- [ ] Keyboard focus and skip link must be visible and functional.
- [ ] Pointer, touch, and keyboard actions must have identical outcomes.
- [ ] Form error association and success announcements must remain present.
- [ ] Desktop, 390px, and 320px layouts must pass overflow checks.
- [ ] Reduced motion and long-content handling must pass checks.
- [ ] Existing assignment and persistence smoke checks must pass.
- [ ] Screenshots and packaged source must be refreshed.

The browser smoke suite covers the implemented token contrast, local font, focus, reduced-motion, form, filters, and viewport checks. Manual screen-reader and operating-system high-contrast testing should be completed before claiming full WCAG conformance.
