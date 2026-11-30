# Frontend UI agent guide

Use these instructions for all UI work in this Next.js app.

## Goals

- Make the app easy to use on a phone first, then scale it up for tablet and desktop.
- Keep screens calm, clear, and focused on people, events, and attendance.
- Prefer short labels and useful information over marketing copy or decoration.
- Reuse small components and shared styles so pages feel like one app.

## Before changing the UI

- Read the page, its components, and the relevant styles before editing.
- Check the current behavior and preserve existing data flows and actions.
- Identify the narrow-screen layout before designing the desktop version.
- Keep changes within `frontend/` unless the task requires a backend change.

## Layout and responsive behavior

- Start at 360px wide. Avoid horizontal scrolling, clipped controls, and tiny tap targets.
- Use one-column layouts on phones; add columns only when content has room to breathe.
- Keep navigation visible and compact on mobile. Let long lists scroll within the page.
- Let headings, buttons, cards, and labels wrap naturally. Do not shrink text to make a layout fit.
- Use comfortable spacing and controls at least 44px tall where practical.
- Check at phone, tablet, and desktop widths after each substantial layout change.

## Components and styles

- Break repeated or independently meaningful UI into small, named React components.
- Keep page components focused on state and composition; move reusable presentation into `components/`.
- Use the shared design tokens and component classes in `app/globals.css`. Add or change tokens instead of introducing one-off colors.
- Avoid giant JSX lines, duplicated markup, magic spacing values, and unnecessary visual elements.
- Format TypeScript and TSX with two-space indentation, consistent double quotes, and semicolons.
- Put JSX elements on separate lines with clear indentation. Split long prop lists and conditional render branches across multiple lines.
- Keep functions and components focused; use descriptive names and extract complex conditions into named variables or helpers.
- Organize CSS into readable blocks with one declaration per line, blank lines between related sections, and clearly separated media queries.
- Preserve the formatting of nearby code when editing, and reformat any touched dense or hard-to-read block instead of adding more one-line code.
- Remove unused imports, variables, and obsolete styles introduced by the change.
- Use semantic HTML, visible focus states, accessible names, and keyboard-operable controls.
- Keep empty, loading, error, and success states concise and visually consistent.

## Visual direction

- Keep the palette restrained: warm neutral surfaces, dark readable text, and one chosen accent color.
- Use color to distinguish actions and status, not as decoration on every element.
- Use one type scale and consistent corner radii, borders, and spacing.
- Favor clear hierarchy and whitespace over dense cards, nested panels, or long explanatory text.
- Do not add gradients, illustrations, or extra copy unless they improve a real user task.

## Completion

- Summarize the UI changes and any responsive behavior that changed.
- Run `npm run build` from `frontend/` after UI changes when the environment allows it.
