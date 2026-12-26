# @repo/frontend

Shared HeroUI-based UI, theme, fonts, form components and browser/server
utilities used by every frontend app in this repo (`apps/client`, and future
frontend apps).

This package holds only things **more than one app could reuse**. Anything that
belongs to a single product surface — pages, actions, API types, page
layouts — lives in [`@repo/frontend-features`](../features/README.md) instead.

## UI components

All UI comes from `@repo/frontend/ui`. It re-exports everything in
[HeroUI](https://www.heroui.com/docs/react/getting-started) v3 (`@heroui/react`) plus the few components
HeroUI lacks. **Never import `@heroui/*` outside this package** — an ESLint
`no-restricted-imports` rule (`packages/eslint-config/react.js`) fails the lint if a
page or app does, so a library swap stays a one-package change.

Custom components, in `src/ui/`:

- `StatusBadge` — small label over `Chip`: `default` (good, green tint), `soft-warning` (waiting, honey),
  `secondary` (neutral), `soft-danger`, `destructive`, `outline`.
  Not HeroUI's `Badge`, which is an anchored dot or count.
- `Button` — HeroUI's `Button` with a spinner while `isPending`, in place of its own icon. It shadows
  HeroUI's `Button`, like `Select` below.
- `Select` — custom, generic over options: `options`, `identifier`, `onSelect`,
  `renderListItem`, `renderLabel`, `multiple`, `keepListShown`. It shadows HeroUI's own
  `Select` (the explicit export in `src/ui/index.ts` wins over `export *`), so
  `Select` from `@repo/frontend/ui` is always this one.
- `Toaster` — `Toast.Provider` with the app's default placement; mounted once by `AppTheme`.
- `Tree`, `TreeItem`, `TreeItemContent`, `useDragAndDrop`, `DropIndicator` — React Aria's tree with drag and drop
  (mouse and keyboard), which HeroUI does not offer.

HeroUI differs from the shadcn habits: handlers are `onPress`, not `onClick`
(`isDisabled`, `isPending`, `isIconOnly`); parts are compound (`Table.Row`,
`Dropdown.Item`); a link styled as a button is
`<Link className={buttonVariants({ variant: "primary" })}>` (no `asChild`);
`toast.danger`, not `toast.error`. HeroUI needs no provider.

Add a component HeroUI lacks as `src/ui/<name>.tsx`, with one line in
`src/ui/index.ts`: `export * from "./<name>.tsx";`. Import `cn` from `../utils`.

`Alert` and `toast` take their background and border from their status, in `src/styles/theme.css`.
A `password` field from `FormInput` or `RHFInput` always has its own show/hide button.
`Form` shows the form's `root` error in an alert above the fields, and a new submit clears it. Every API error of
a form goes there with `form.setError("root", { message })`; a toast is for errors outside a form.
For an image use `RHFImageInput`: a square that takes a drop or a click, shows the image and clears it. Its value is a `File`, the
saved image, or `null`. `ImageInput` is the same square without a form.
For a date use `RHFDatePicker`, never `type="date"`: its form value is a `YYYY-MM-DD` string. Two days in one field, outside a form, are
`components/date-range-picker`.

## Theme

`src/styles/theme.css` maps HeroUI's tokens (`--accent`, `--danger`, `--surface`,
`--field-*`, ...) onto the brand palette; `--primary` is the source of
`--accent`. Each app imports `@heroui/styles` and then this file from `globals.css`.

To change the look, edit one place:

- **Colours:** the `:root` (light) and `.dark` blocks. Each token is also a Tailwind colour, such as `bg-brand`,
  `text-brand-muted`, `bg-highlight`, `bg-highlight-soft`, `bg-primary-tint` and `bg-secondary`. Emails cannot
  read them: copy a change to `packages/frontend/emails/src/theme.ts`.
- **Shape:** `--control-radius` (buttons, inputs), `--chip-radius` and `--card-radius`. The classes are
  `rounded-control`, and `rounded-2xl` for a card.
- **Icons:** `--icon-stroke` sets the line width of every icon. They are all from `lucide-react`.
- **Fonts:** `src/fonts`. `h1` to `h3` use the heading font on their own; use `font-heading` for a price.
- **Logo colours:** the `--logo-*` variables. Its shape is in `src/components/logo`: `Logo`, and `LogoMark`
  without the name. Use `tone="brand"` on `bg-brand`, and set the size with a font size class. The favicons and
  `apps/files/assets/logo` are images of the same logo, so make them again after a change.

`bg-brand` also makes the focus ring honey; reset it with `[--focus:var(--ring)]` on a white card inside one.

A honey button is `<Button className="button--highlight">`.

## Layout

- `src/ui/` — `index.ts` re-exports HeroUI and the custom components
  (`button`, `status-badge`, `toaster`), imported as `@repo/frontend/ui`.
- Everything else is a directory `<path>/<name>/index.tsx`, reachable through one
  export pattern (`"./*": "./src/*/index.tsx"`), so `@repo/frontend/<path>/<name>`
  resolves to `src/<path>/<name>/index.tsx`:
  - `src/components/<path>` — shared composite components (form helpers under
    `form/`, `logo`, `container`), imported as `@repo/frontend/components/<path>`.
  - `src/fonts` — shared font setup (Geist, Noto Sans Arabic, Alexandria), imported as `@repo/frontend/fonts`.
  - `src/theme/<name>` — `app-theme` (theme provider + toaster), imported as
    `@repo/frontend/theme/<name>`.
  - `src/utils` — the `cn()` helper, imported as `@repo/frontend/utils`.

## `src/utils` — the non-React half

Framework-agnostic helpers with no JSX. They sit under `utils/` rather than in a
second package because splitting them out bought nothing but a second manifest,
a second tsconfig and a second entry in every consumer's `transpilePackages`.

- `src/utils/api-client` → `@repo/frontend/utils/api-client`. Exports the
  static-only, **browser-only** `ApiClient` class: `ApiClient.get/post/put/patch/delete`.
  Calls send the token from `useAuthStore` as a bearer header unless given
  `{ guest: true }`. The app must call `ApiClient.configure({ refreshUrl })` once
  (`endpoints.ts` does) so the client knows where to refresh. **It never
  throws** — every path resolves to a discriminated `ApiClientResponse<T>`, so
  callers branch on `success` rather than wrapping calls in `try`/`catch`. On a
  401 it refreshes the token once through the same-origin refresh route and
  replays the request. If refresh fails, or the replay is 401 again, the session
  ends and the page reloads. Concurrent refreshes share one in-flight promise.
  `ApiClient.refreshSession()` does the same refresh on demand. A call may pass `signal` to stop it
  (`error: "ABORTED"`) and `onUploadProgress` to follow its body, which sends it with `XMLHttpRequest`.
- `src/utils/auth-store` → `@repo/frontend/utils/auth-store`. `useAuthStore`, a
  zustand store holding the access token in memory only. React code subscribes;
  `ApiClient` reads it with `useAuthStore.getState()`. A reload re-hydrates it
  from the httpOnly cookie (see `layout/auth-provider` in features).
- `src/utils/leave-guard` → `@repo/frontend/utils/leave-guard`. `guardLeave(action)` runs a navigation that
  does not use a link (menu items, the locale switcher), so a page with unsaved changes can ask first.
- `src/utils/img-url` → `@repo/frontend/utils/img-url`. `imgUrl(path)` builds an image URL from
  `NEXT_PUBLIC_STATIC_IMAGES_URL` (the files app; default `/`) and a path, with one `/` between.
- `src/utils/cookies` → `@repo/frontend/utils/cookies`. `"use server"` accessors
  over `next/headers`, keyed by the `Cookies` enum and named `<NEXT_PUBLIC_COOKIES_PREFIX>-<key>`. Auth tokens are stored
  httpOnly, so they are readable from the server only — never from the
  browser — and are set or cleared only by the route handlers in features.

Both are `index.ts`, not `index.tsx`, so each needs an exact key in the
`package.json` `exports` map — the `./*` wildcard only resolves `.tsx` barrels.
The same applies to `./ui` and
`./styles/theme.css` (not a JS/TS module at all), imported with
`@import "@repo/frontend/styles/theme.css";`.

## `src/i18n` — localization

Everything locale-related lives here; apps and `@repo/frontend-features` only
consume it. Built on `next-intl`, with the locale always in the URL
(`/en/...`, `/ar/...`).

- `routing.ts` — locales (`en`, `ar`), default locale, `isLocale`, `getDirection`.
- `navigation.ts` — locale-aware `Link`, `redirect`, `usePathname`, `useRouter`.
  Use these instead of `next/link` / `next/navigation` in any page that is
  served under `[locale]`; paths never include the prefix.
- `request.ts` — the request config the apps' `next.config.ts` hands to
  `createNextIntlPlugin` (messages, UTC time zone).
- `proxy.ts` — re-exported by each app as `src/proxy.ts` (with its own `config`).
- `messages/en.json`, `messages/ar.json` — one file per locale. `ar` is checked
  against `en` at compile time, and keys passed to `t()` are typed.

`components/markdown-editor` (`MarkdownEditor`, with `components/form/rhf-markdown-editor` for forms) edits
Markdown with image upload; `components/markdown-view` shows it, also in server components, with the same look
(`styles/markdown-content.css`). `components/video-player` loads its code and the video's URL only on play.

`components/lightbox-image` wraps a thumbnail so that a click opens the full image in a white box. Use it
for content images, such as a user's picture. Use a plain `next/image` for a logo or an illustration.

`components/query-provider` (react-query cache, mounted by each app's root layout),
`components/i18n-provider` (messages + react-aria locale) and
`components/locale-switcher` complete the set. Style RTL-safely: logical
utilities only (`ps-*`, `ms-*`, `start-*`, `text-start`, `border-s`), and
`rtl:rotate-180` on directional icons.
