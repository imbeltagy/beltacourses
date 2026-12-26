import { resolve } from "node:path";
import { config } from "dotenv";

// The first file that sets a variable wins.
config({
  path: [
    ".env",
    "../apps/api/.env",
    "../apps/uploads/.env",
    "../apps/client/.env",
  ].map((file) => resolve(__dirname, file)),
  quiet: true,
});
