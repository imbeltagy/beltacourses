# @repo/frontend-features

Everything that belongs to a product surface rather than to a design system:
pages, the browser actions behind them, the API types those actions speak, and the
page shells they render into.

The split against [`@repo/frontend`](../common/README.md) is "would a second app
reuse this unchanged?" — a `Button` yes, the login page no.

## Why the pages live here and not in the app

`apps/client` is **a router and nothing else**. A route file does one thing:

```tsx
// apps/client/src/app/(auth)/login/page.tsx
export { default } from "@repo/frontend-features/pages/auth/login";
```

So when `apps/admin` arrives it mounts the same page under its own URL without
either app owning the implementation, and a page can move between URLs without
its code moving. Anything that genuinely cannot leave the app — `middleware.ts`,
`not-found.tsx`, the root layout, a guarding route-group layout — stays in the
app. A route handler stays only as a one-line `route.ts` re-exporting from
`api/route-handlers/`.

## Layout

One export pattern, `"./*": "./src/*/index.tsx"`, so
`@repo/frontend-features/<path>/<name>` resolves to `src/<path>/<name>/index.tsx`.

```
src/
├── pages/<area>/<page>/
│   ├── index.tsx        the page — a server component, re-exported by the app
│   ├── components/      markup used by this page only
│   └── hooks/           this page's state and submit handlers
├── layout/<name>/       page shells (auth-layout, main-layout, app-header, app-footer, dashboard-layout, ...) plus
│                        auth-provider, auth-guard and email-confirmation-gate
├── api/actions/<area>/  plain browser functions over ApiClient, one file per function
├── api/actions/utils/   steps that several actions share (register-and-login)
├── api/hooks/<area>/    react-query hook per action (login-hook.ts → useLogin)
├── api/query-keys.ts    every query key
├── api/route-handlers/  auth/ (login, moderator-login, refresh, logout,
│                        reset-password, change-password), utils/
├── types/api/           request/response shapes for those actions
├── configs/             endpoints and other per-feature constants
├── components/<name>/   shared by several pages; `academy-tabs` is the academy page body of both apps,
│                        `edit-button` and `edit-dialog` wrap every edit form of a read-only page, `form-drawer` holds a long one,
│                        `data-table` is a table whose header stays for errors and empty lists,
│                        `table-card` puts the filters, the table and the pagination in one card,
│                        `details-drawer` shows one row beside its list, `more-menu` holds the actions without a button,
│                        `table-date-range` keeps two days in the URL,
│                        `image-field` and `video-field` upload on pick (`video-field/upload/` sends a video in
│                        parts with Uppy, without React), `unsaved-changes` asks before leaving
├── utils/               localize-error, action-error, has-permission, decode-reset-token,
│                        safe-redirect-path, with-query, ...
└── hooks/               use-busy-uploads, use-is-mounted, use-submit-once, use-price-label, use-byline, use-guest-paths, use-owner-label,
                         use-author-label, use-student-label, use-status-actions,
                         use-upload-content-image, use-query-state, use-can, use-is-super-admin, use-debounced-value, use-gender-options, use-hydrated,
                         use-send-reset-link, use-send-confirmation-email
```

`components/page-wrapper` is the `main` of a page. Client pages use `align="center"`; the default keeps the title at the
start, for the dashboard. A client page with its own `main` takes `CLIENT_PAGE` from `configs/page-width`, or at least
`flex-1`, so the footer stays at the bottom.

### The page triad

A page directory splits three ways so that each part changes for one reason:

- **`index.tsx`** stays a server component and holds the static half — headings,
  copy, translations, URL params. It never fetches; it passes params down.
- **`components/`** holds the `"use client"` markup. It reads state from a hook
  and renders it; it contains no schema and no API call.
- **`hooks/`** owns the form schema, the `useForm` instance and the submit
  handler. Changing which action a form posts to touches this file and nothing
  else.

Only `index.tsx` is reachable from outside the package — `components/` and
`hooks/` are private to their page by virtue of the export pattern.

### Actions, data hooks and the session

Actions are plain browser functions (no `"use server"`) grouped by API area
(`api/actions/auth/`, `api/actions/users/`), one `<purpose>-action.ts` file per function, not by page, because two pages often hit
the same endpoint. They call `@repo/frontend/utils/api-client` and return its
discriminated `ApiClientResponse`-shaped result, so a hook branches on `success`.
Client components use the react-query hooks in `api/hooks/<area>/`, one
`<purpose>-hook.ts` per action. Queries unwrap the result and throw an `ActionError`
(`errorCode(error)` gives the code for `localizeError`); mutations resolve to the
`{ success, error }` result and invalidate the related `api/query-keys.ts` keys.
The `catalogue` actions are public and send no token. Its lists that load while scrolled are the
`list-all-catalogue-*` hooks, and `api/utils/pages.ts` pages them.
`useGetLectureVideo` and `useGetIntroVideo` are reads, but mutations that throw: the video player asks on each
play, needs a fresh link every time (a link expires, so none is cached) and shows "Try again" on a rejection.
`useGetCurrentUser` loads the signed-in user, and `useCan` tells whether they hold a permission.

`api/route-handlers/` holds the only code that sets or clears the httpOnly auth
cookies (login, moderator-login, refresh, logout, reset-password, change-password), each exported as `POST` and
re-exported by the apps as `app/api/auth/**/route.ts`. Cookies expire with their
tokens. `layout/auth-provider` hydrates `useAuthStore` from the access cookie;
`layout/auth-guard` redirects to `/login` when neither cookie exists.
`layout/email-confirmation-gate` shows the "Confirm your email" page instead of the app
to users who can do nothing until they confirm.

`types/api/` mirrors the API's wire shapes. These are hand-written rather than
generated from the OpenAPI schema for now; if that becomes a drift problem the
generator is the fix, not looser types.

### Buying and learning

Public pages ask about the signed-in user only when `components/session` says there is one; `MainLayout` sets it.
`useLearnCourse` reads the public course and falls back to the management view, which an owner can still read once
a course is closed. Every heart looks in the one answer of `useGetSavedCourseIds`.
