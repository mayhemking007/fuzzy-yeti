# Fuzzy Yeti — Design

**Direction:** literary reading desk; proposed visual details pending accessibility and implementation review. Scope: REQUIREMENTS.md.

## Identity
A warm, editorial workshop rather than a generic SaaS dashboard. Restrained corners, fine rules, book-spine motifs, compact numbered tool catalogue, generous reading space and asymmetric desktop composition. Fuzzy Yeti is the brand; a mascot is optional and not a launch dependency. Avoid a large marketing hero, excessive cards, decorative gradients and distracting animation.

## Tokens
| Semantic role | Proposed light value |
|---|---|
| Sidebar / forest ink | #25372D |
| App background / paper | #F2EFE5 |
| Reading surface / parchment | #FBF9F1 |
| Primary action | #345342 |
| Accent / book cloth | #9C5E48 |
| Decorative gold | #C6BE99 |
| Secondary accent / slate | #526A78 |
| Main text | #30392D |

Use CSS custom properties for surface, text, muted text, border, focus, primary, error, success and reader-specific roles. Gold is decorative until contrast-tested. Define dark equivalents and verify WCAG 2.2 AA contrast. Candidate fonts: Fraunces or Lora for headings, Inter or DM Sans for UI, Literata for reading. Select and self-host licensed fonts where practical; system fallbacks required. Proposed spacing scale 4/8/12/16/24/32/48px; restrained 4–8px radii. These are implementation defaults, not approved pixel specifications.

## Shell and navigation
Desktop: persistent collapsible forest sidebar (~19% width as a starting point), main content and optional secondary column. Sidebar: brand, Home, All tools, Read (reader/preview), Edit (metadata/cover/chapters), Create (text/article), Convert (EPUB to KEPUB), Settings, Feedback, Support. Search, recent and favorites are optional if they do not delay V1. Smaller screens use compact rail or drawer; mobile content stacks. Keep primary actions reachable and avoid horizontal page overflow.

## Homepage
Main column: concise purpose, universal drag/drop and file picker, then article/text creation entry points and numbered catalogue grouped by task. Secondary column: interactive sample reader and support placement. After valid import, offer applicable actions without requiring another upload. Invalid files receive clear explanation and retry. No empty sponsor placeholders.

## Utility pages
Descriptive heading, one-sentence purpose, immediate input/action, processing disclosure, relevant limitations and concise help. Reuse shell and workspace. Article converter: URL panel and rich-text editor side by side on desktop, stacked on mobile. Both usable from first render. Success populates editor unless existing edits need confirmation; failure keeps URL and highlights manual paste without hiding either panel. Rich text toolbar supports semantic formatting, links, images, lists, quotes, tables and code; provide accessible labels and keyboard shortcuts where appropriate. Show missing image warnings and allow replacement or omission.

## Shared workspace
Desktop toolbar: book title, mode switch, undo/reset where applicable, export. Left: contents/chapter navigation. Center: reader/editor/preview. Right: context settings. Panels collapse or become drawers on narrow screens; distraction-free reader hides nonessential chrome. Preserve active book and edits across modes; confirm destructive reset, replacement or navigation away when unsaved work would be lost. Show progress, cancel where supported, errors with recovery, and export success without claiming a device save.

## Appearance and preview
App light/dark theme, reader light/sepia/dark and device preset are independent. Reader font, size, margins, line spacing and pagination/scroll controls persist locally. Device presets approximate Kobo, Kindle, mobile, tablet and desktop; grayscale is a simulation. Label approximations. Preview actual generated output when available. UI theme never silently modifies exported CSS.

Later mood concepts: Old Library (warm), Midnight Study (quiet), Autumn Letters (earthy), Coastal Morning (calm), Minimalist (neutral), Lavender Hours (soft). Do not implement named palettes in V1 beyond required appearances. Shared tokens may later support BookPal.

## Processing and trust
Place local/server-assisted/upload-required disclosure next to action, not only in footer. Example local: “Your book stays on this device during this operation.” Article URL: “Our server retrieves the public article; editing and book creation happen on your device.” If remote image retrieval or native conversion needs server assistance, disclose data and obtain explicit consent before sending. Do not claim no network activity. Provide local-data clearing controls.

## Support and advertising
Small support CTA in sidebar/discovery areas. Future sponsor slots in secondary discovery column, below catalogue or utility interface, or between guide sections; collapse when unused. Clearly label paid placements. No advertising in workspace, dropzone, global navigation or near export/download controls. No auto ads, overlays or interstitials. No ad scripts on workspace routes.

## Accessibility and state checklist
Use semantic landmarks, labels, visible focus, logical tab order, keyboard-operable menus/dialogs, focus restoration, accessible status announcements, reduced-motion support and adequate touch targets. Do not rely on color alone. Test empty/loading/error/success/unsupported states, narrow mobile and desktop, long titles, large text, zoom and dark appearance. Book content accessibility depends partly on source; do not claim full compliance without verification.
