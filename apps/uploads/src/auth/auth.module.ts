import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AppTokens } from "@repo/backend/app-token";
import { AccessTokenVerifier, SessionReader } from "@repo/backend/auth";
import { appTokensProvider } from "./app-tokens.provider";
import { AuthGuard } from "./auth.guard";

@Global()
@Module({
  providers: [
    AccessTokenVerifier,
    SessionReader,
    appTokensProvider,
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [AppTokens],
})
export class AuthModule {}
