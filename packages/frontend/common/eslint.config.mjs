import { config } from "@repo/eslint-config/react";

export default [
  ...config,
  {
    // This package owns the HeroUI wrapper, so it alone may import it.
    rules: { "no-restricted-imports": "off" },
  },
];
