import type { Metadata } from "next";
import { hasSessionCookie } from "../../../utils/has-session-cookie";
import { InvitationContent } from "./components/invitation-content";

/** The token is in the URL, so the URL must not be sent as a Referer. */
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function InvitationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, hasSession] = await Promise.all([
    searchParams,
    hasSessionCookie(),
  ]);
  const token = typeof params.token === "string" ? params.token : "";

  return (
    <InvitationContent key={token} token={token} hasSession={hasSession} />
  );
}
