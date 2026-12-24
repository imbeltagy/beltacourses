import { AuthLayout } from "@repo/frontend-features/layout/auth-layout";

/** Apart from `(auth)`, which sends signed-in moderators away. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
