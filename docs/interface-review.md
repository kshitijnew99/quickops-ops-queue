# QuickOps queue review

## Scope and coverage

This review covers finding a request, reading its assignment and clearing filters on the Next.js queue. It uses the Manrope and dark CSS tokens in `docs/design-system.md`. The [mobile](proposal-390.png) and [desktop](proposal-1280.png) previews are browser prototypes with the nine supplied requests. The live app still uses the original layout.

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | Tab sequence, focus rings, empty search recovery | 1 finding |
| Layout | Header, summary, team and queue measurements across seven widths | 2 findings |
| Writing | Queue heading and instructions | 1 finding |
| Typography | Computed size of mobile filters | 1 finding |
| Colors | Computed backgrounds of the three action buttons | 1 finding |
| UI | Search and filter control boundaries, keyboard states | Clear within scope |
| Motion | Reduced motion in the browser and guards in app/feedback.css | Clear within scope |

## Findings

| Severity | Domain | Location | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| Medium | Layout | app/globals.css:31 | A 680px table inside a 356px panel on a 390px phone | Group each request into stacked rows at narrow widths, keeping column labels accessible | The assignment begins at x=519. Seeing the outcome requires sideways scrolling. |
| Medium | Layout | app/page.tsx:123 | Intro, four tall metrics and three workload cards precede the request list | Compact the summary and move the queue above workload details. Keep free capacity visible and provide a jump link to the team. | First title moves from 1,531px to 601px on mobile and 963px to 521px on desktop in the preview. |
| Medium | Accessibility | app/page.tsx:153 | Clearing filters removes the focused button and focus returns to the document | Focus the search input after clearing and announce the restored result count | Keyboard users can immediately refine the search. |
| Low | Writing | app/page.tsx:146 | “Prioritized and ready for your next move.” | “Highest priority first, then oldest request.” | Explains the order at the point of action. |
| Low | Colors | app/globals.css:27 | Three white filled buttons | Give New request an outlined style and keep Run assignment prominent | The navigation shortcut competes with the main operation. |
| Low | Typography | app/globals.css:30 | Filter selects stay at 13px on narrow screens | Use the mobile input size token and stack filters if values clip | Longer choices need room at 320px. |

## Verification

In headless Edge, open the queue with writes blocked. Measure the first request title, last cell and table dimensions at widths 1440, 1280, 1024, 768, 640, 390 and 320. The document fit at each width. The table scrolled internally at 640px and below. A 320px RTL check also fit the document width.

Tab from the skip link through effort points. All 11 stops had a visible outline on the element or its wrapper. Search for an unmatched string, then activate Clear filters. Focus landed on the document body.

In the temporary layout at 390px the first assignment began 666px from the top. At 320px it began 718px from the top. The desktop preview keeps the table. Moving the team below the list makes individual workloads harder to reach in long queues, so retain direct access to team capacity when implementing.

**Not verified** — physical touch devices, 200% browser zoom, screen readers, automated accessibility audit, slow-motion playback, or error and loading flows in the prototype.

## Verdict

Approve within the inspected scope. Prioritize mobile assignment visibility and keyboard recovery. The previews illustrate the layout only.
