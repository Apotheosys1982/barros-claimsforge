# BARROS Surface · local design preview

RealtyForge supplied the layout reference. ClaimsForge is the first consumer. This private preview has no independent distribution rights. The existing ClaimsForge license and component notices remain in force.

## Contract

Use `tokens.css` independently for the palette, spacing, focus and type scale. Set `data-mode="dark"` on the document root for the workstation theme. Use the semantic foreground and background pairs together. The bright review swatch is an accent. The darker attention text carries the label in light mode.

The React adapter in `components.jsx` imports the tokens and a full-page stylesheet. The stylesheet sets global element rules for a dedicated document. Scope it before embedding in a different host. Apps supply the font, icon components, labels and callbacks. No router, storage, document reader, identity or execution dependencies enter Surface.

| Element | Input | Contract |
| --- | --- | --- |
| Navigation | Label, icon, optional hint, current label and selection callback | Current page is semantic. Collapsing retains accessible labels. On mobile open the same links in a modal. |
| Panel | Title, optional action and child content | A section groups a single task. The action must reach a working control. |
| Metrics | Pairs of unique labels and values | A description list renders values computed by the consumer. Distinguish missing observations from zero. |
| Status | Text and optional warn or alt tone | Text carries meaning without relying on color. |
| Modal | Title, close callback, children, optional drawer style | Escape and dismissal cancel. Only an explicit, labeled action can request an effect. |

## Consumer boundaries

The operations overview prioritizes review. A difference compares current source and entry values and may be visible before a check. Processing activity uses the sample marker, reviewed fields, scan provenance and decision receipts. The approval dialog is separate from correction. ClaimsForge still enforces the order transition. A pending, rejected or canceled action cannot create an approval receipt. Assistant replies are read-only snapshots. The assistant never receives a write callback.

Keep conversation-first, command-first and evidence-first products free to choose their own layout. The sidebar, register and port illustration are one consumer’s presentation. No other applications have adopted the package in this preview.
