# Fuzzy Yeti — Product

**Status:** V1 planning baseline. Scope authority: [REQUIREMENTS.md](REQUIREMENTS.md).

## Purpose and positioning
Fuzzy Yeti is a digital reading workshop: bring a book or something worth reading, make it yours, and take it to your preferred device. It is a consumer product, not a portfolio demonstration. The differentiator is the connected workflow, not the number of converters. No account or payment is required in V1.

Suggested positioning (draft): **Make reading yours.** Use descriptive tool names alongside the brand so that visitors immediately understand the utility. The name does not require a literal mascot or mountain-themed interface.

## Customers and jobs to be done
| Audience | Job | Success |
|---|---|---|
| Kobo owner | Convert an EPUB and inspect it before transferring | Working KEPUB, verified on Kobo |
| Digital reader | Open a book without installing software | Immediate, comfortable reading |
| Ebook owner | Fix metadata, cover or unwanted chapters | New book with intended edits and original intact |
| Article reader | Save long-form writing for offline reading | Readable EPUB even when URL extraction fails |
| Writer/student | Turn formatted notes or writing into a book | Structured book with chapters and cover |

## Core journeys
1. **Existing book:** upload once → choose read/edit/preview/convert → adjust → export or continue reading. Retain active state when switching modes.
2. **Article:** enter URL or paste formatted content directly → review extracted or pasted content → edit metadata and cover → preview → export. On extraction failure, explain the known reason, retain URL and immediately offer the same editor. Never make extraction a prerequisite.
3. **Original writing:** open text creator → write/paste → organize chapters → customize cover → preview → export.
4. **Exploration:** open sample book without registration → try reader controls → upload own book when ready.

For each journey, make the next action clear, preserve work during recoverable failures and distinguish local from server-assisted processing before transfer. Do not promise exact device rendering or universal format compatibility.

## V1 product priorities
All R-01–R-11 are in scope. Sequence foundational reader and book engine first, then preview, editing, conversion and creation. The article fallback is essential, not an optional enhancement. Ship a complete usable workflow rather than disconnected demos. See ROADMAP.md for sequencing and gates.

## Discovery and retention
Provide direct, indexable utility routes with a useful tool immediately available, descriptive titles, concise instructions, limitations and privacy explanations. Avoid thin duplicate landing pages. Link related tools to the same workspace. Initial distribution experiments: relevant Kobo/ebook communities where self-promotion is permitted, useful how-to articles and sharing the product with readers. No paid acquisition commitment. Measure repeat tool usage, not time spent for its own sake.

## Measurement
Use privacy-conscious explicit events from the first functional slices. Review weekly after launch: tool entry-to-completion rate, error categories, article extraction success, fallback completion, export initiation, local-processing share, returning usage where permitted and feedback themes. Define denominators and reporting periods; distinguish operation counts from unique books and exports from actual device saves. Do not set arbitrary growth targets before baseline data exists. Never collect book contents, titles, filenames or article URLs in analytics.

## Business model
Launch with unobtrusive donation CTA; verify India payout eligibility before selecting provider. Curated relevant sponsorships are the preferred next step, with clearly labeled placements and honest aggregate metrics. AdSense is a last resort, not a V1 integration. Keep personal workspaces ad-free, including advertising scripts. Public statistics and sponsor inquiries follow meaningful usage; no fabricated counters. No subscriptions or account system in V1.

## Beyond V1
Evaluate mood themes, bookmarks/highlights/notes, article collections, additional conversion and manipulation tools based on usage. BookPal is an independent future product with shared visual identity, not a dependency or a reason to build authentication now. It can soft-launch independently and needs its own safety, moderation and privacy specification.

## Product decisions
Brand name is confirmed; domain, tagline, mascot, final brand assets and distribution experiments remain open. Changes to scope or privacy promises require approval and an update to REQUIREMENTS.md.
