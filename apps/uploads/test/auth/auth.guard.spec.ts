import { ACCESS_SECRET as SECRET, DOMAIN } from "../helpers/auth-env";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { AppTokens } from "@repo/backend/app-token";
import { AccessTokenVerifier, type SessionReader } from "@repo/backend/auth";
import { ErrorCode } from "@repo/backend/errors";
import { Auth } from "../../src/auth/auth.decorator";
import { AuthGuard } from "../../src/auth/auth.guard";
import type { AuthOptions } from "../../src/auth/auth.types";
import { errorWith } from "../helpers/error-with";

const APP_SECRET = "p".repeat(32);
const api = new AppTokens("api", APP_SECRET);

const userToken = (
  claims: object = {},
  { typ = "at+jwt", audience = DOMAIN, expiresIn = 60 } = {},
) =>
  new JwtService({ secret: SECRET }).sign(
    {
      sub: "user-1",
      sid: "sid-1",
      role: "teacher",
      email_confirmed: true,
      ...claims,
    },
    {
      header: { alg: "HS256", typ },
      issuer: `${DOMAIN}/auth/login`,
      audience,
      expiresIn,
    },
  );

describe("AuthGuard", () => {
  const sessions = { get: jest.fn() };
  const guard = new AuthGuard(
    new Reflector(),
    new AccessTokenVerifier(),
    sessions as unknown as SessionReader,
    new AppTokens("uploads", APP_SECRET),
  );

  const run = (options: AuthOptions | undefined, token?: string) => {
    const handler = () => {};
    if (options) {
      Auth(options)(
        {},
        "route",
        Object.getOwnPropertyDescriptor({ handler }, "handler") ?? {},
      );
    }
    const request: { headers: object; user?: unknown } = {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    };
    const context = {
      getHandler: () => handler,
      getClass: () => Object,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return guard.canActivate(context).then(() => request.user);
  };

  beforeEach(() => sessions.get.mockResolvedValue({ userId: "user-1" }));

  it("fails a route that says nothing about who may call it", async () => {
    await expect(run(undefined)).rejects.toThrow("Missing @Auth()");
  });

  it("lets anyone into an open route", async () => {
    await expect(run({ caller: "anyone" })).resolves.toBeUndefined();
  });

  describe("a user route", () => {
    it("sets the user of a live session", async () => {
      await expect(run({ caller: "user" }, userToken())).resolves.toEqual({
        id: "user-1",
        role: "teacher",
      });
    });

    it.each([
      ["no token", undefined],
      ["an expired token", userToken({}, { expiresIn: -10 })],
      ["another audience", userToken({}, { audience: "http://else" })],
      ["a refresh token", userToken({}, { typ: "rt+jwt" })],
      ["an app token", api.signFor("uploads")],
    ])("refuses %s", async (_, token) => {
      await expect(run({ caller: "user" }, token)).rejects.toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });

    it.each([null, { userId: "user-2" }])(
      "refuses the session %j",
      async (session) => {
        sessions.get.mockResolvedValue(session);

        await expect(run({ caller: "user" }, userToken())).rejects.toThrow(
          errorWith(ErrorCode.SESSION_EXPIRED),
        );
      },
    );

    it("keeps other roles out of a super admin route", async () => {
      await expect(
        run({ caller: "user", role: "super_admin" }, userToken()),
      ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
    });

    it("wants a confirmed email, except for the roles let in", async () => {
      const token = userToken({ email_confirmed: false });

      await expect(run({ caller: "user" }, token)).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_NOT_CONFIRMED),
      );
      await expect(
        run({ caller: "user", unconfirmed: ["teacher"] }, token),
      ).resolves.toMatchObject({ id: "user-1" });
    });
  });

  describe("a route of the API", () => {
    it("takes the app token of the API", async () => {
      await expect(
        run({ caller: "api" }, api.signFor("uploads")),
      ).resolves.toBeUndefined();
    });

    it.each([
      ["no token", undefined],
      ["a user token", userToken()],
      ["a token for the API", api.signFor("api")],
    ])("refuses %s", async (_, token) => {
      await expect(run({ caller: "api" }, token)).rejects.toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
    });
  });
});
