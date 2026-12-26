/**
 * Email clients ignore CSS variables, so the tokens are copied here as literal
 * values. Keep them in step with `:root` in `@repo/frontend/styles/theme.css`.
 */
export const theme = {
  primary: "#0a6b5e",
  primaryForeground: "#ffffff",
  foreground: "#0e2a26",
  muted: "#526964",
  background: "#f2f7f5",
  card: "#ffffff",
  border: "#dce6e2",
} as const;
