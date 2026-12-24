"use client";

import { createContext, useContext } from "react";

const SessionContext = createContext(false);

/** Tells public pages whether to ask for anything about the signed-in user. */
export function SessionProvider({
  isSignedIn,
  children,
}: {
  isSignedIn: boolean;
  children: React.ReactNode;
}) {
  return <SessionContext value={isSignedIn}>{children}</SessionContext>;
}

export const useIsSignedIn = () => useContext(SessionContext);
