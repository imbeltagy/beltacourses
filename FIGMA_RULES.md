# Figma rules

Rules for the [BeltaCourses Figma file](https://www.figma.com/design/AnEofcMyLS342IET11bdfl). Read
this before you add or change a screen.

## Workflow

- Design first: update Figma before you write the UI code. When the two drift, fix both.
- Draw every state a user can reach: empty, sent, error, expired.
- Every form has an error screen named `<App> / <screen> (errors)`. It shows each field that can fail as
  invalid, with its message from `en.json`. Place it at the end of the resource's row, and update it when
  the form's fields or rules change.
- Draw screens in English, light mode, desktop. The code covers Arabic, RTL and small screens.
- Save a named version before you move or delete many nodes.
- Do not delete a node you did not create without asking.

## Pages

| Page          | Holds                                                                              |
| ------------- | ---------------------------------------------------------------------------------- |
| `Foundations` | Colors, typography, icons and components. No screens.                              |
| `Auth`        | Every auth screen of both apps: login, sign up, forgot, reset and change password. |
| `Admin`       | Admin app screens, except auth.                                                    |
| `Client`      | Client app screens, except auth.                                                   |

Draw a screen that both apps share once, never once per app.

## Page layout

A page is split into groups, and a group into resources.

- **Group**: only a title above its rows, such as `Access management`. On `Auth` the groups are
  `Client`, `Admin` and `Client and admin` (shared screens).
- **Resource**: one row, such as `Users`, `Groups`, `Home` or `Lecture edit`. All screens and states of
  the resource sit in that row, the main screen first.
- **Row title**: every row starts with a card that holds only the resource name.

| Element     | Layer name          | Style                                                                                                            |
| ----------- | ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Group title | `Group / <name>`    | Geist Bold 120, `color/foreground`, at `x = 0`                                                                   |
| Row title   | `Resource / <name>` | 1440 wide, as tall as the row. `color/foreground` background, centered Geist Bold 144 text in `color/background` |
| Screen      | `<App> / <screen>`  | 1440 wide, at least 900 tall, aligned to the top of the row                                                      |

`<App>` is `Admin`, `Client` or `Shared`. Put the state in parentheses: `Shared / Forgot password (sent)`.

| Gap                                | Size |
| ---------------------------------- | ---- |
| Between screens in a row           | 160  |
| Between rows                       | 160  |
| Group title to its first row       | 80   |
| Last row to the next group's title | 400  |

When a row grows taller, resize its row title and move everything below it down.

## Icons

- Use [Lucide](https://lucide.dev) icons only.
- Every icon is a component in the `Icons` section of `Foundations`, named `Icon/<Name>` and labelled with
  `<Name>`: the exact name the code imports from `lucide-react`, such as `Trash2`.
- Everywhere else an icon is an instance of that component. Do not paste or draw an icon on a screen.
- To use a new icon, add it to the `Icons` section first, on a 24 × 24 frame with a stroke of 2.

## Building a screen

- Use the components in `Foundations`. If one is missing, add it there, then place an instance. Do not
  detach an instance.
- Bind colors to the `color/*` variables, and spacing and radius to `space/*` and `radius/*`. No raw
  hex values.
- Use the text styles (`sm/regular`, `4xl/bold`, ...). Only group and row titles go without one.
- Headings, prices and the wordmark use Alexandria, also in Arabic. Other text is Geist, and Noto Sans Arabic
  for Arabic text. Code is Geist Mono.
- Use auto layout inside a screen. Only top-level frames are placed by hand.
- `Foundations` mirrors `packages/frontend/common/src/styles/theme.css`. Change a token in both.
- Use the same wording as `en.json`.
