import type { ReactNode } from "react";
import { Cookies, getCookie } from "@repo/frontend/utils/cookies";
import { readEmailConfirmationClaims } from "../../utils/email-confirmation";
import { GateContent } from "./components/gate-content";

export async function EmailConfirmationGate({
  children,
}: {
  children: ReactNode;
}) {
  const accessToken = await getCookie(Cookies.ACCESS_TOKEN);

  return (
    <GateContent initialClaims={readEmailConfirmationClaims(accessToken)}>
      {children}
    </GateContent>
  );
}
