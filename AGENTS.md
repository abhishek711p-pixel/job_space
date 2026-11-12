<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Before calling UI work done

Every change that touches the screen is checked in a real browser, not just typechecked.

1. Open every page the change touches at phone width (375 px) and laptop width (1280 x 720), and once on a short laptop (1024 x 640).
2. Open every dropdown, menu and combobox on those pages. Each must be fully visible: not cut off by a parent, not under another element, not off the screen.
3. No sideways scrolling at phone width.
4. Check dark mode once.
5. Run `npm run test:e2e` (Playwright, see `e2e/`). It checks 2 and 3 automatically. Add pages to `e2e/popovers.spec.ts` when you add pages.

Rules that prevent the bugs we've had:

- Never put `overflow-hidden` on a section that contains a dropdown. Use `overflow-x-clip` when only sideways clipping is needed.
- Menus scroll only themselves. Don't call `scrollIntoView` inside a menu; it also scrolls clipped parents.
- Use `components/ui/Dropdown` and `components/ui/Combobox` for every menu. They open upward when there's no room below.
- Never use a native `<select>`.
