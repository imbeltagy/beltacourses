"use client";

import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useSendResetLink } from "../../../../hooks/use-send-reset-link";

export function useRequestNewLink({
  email,
  onSent,
}: {
  /** `undefined` when the token was unreadable; the user then types it. */
  email: string | undefined;
  onSent: () => void;
}) {
  const router = useRouter();
  const { sendResetLink, isPending } = useSendResetLink({
    onSent,
    onError: (message) => toast.danger(message),
  });

  async function requestNewLink() {
    if (!email) {
      router.push("/forgot-password");
      return;
    }

    await sendResetLink(email);
  }

  return { requestNewLink, isPending };
}
