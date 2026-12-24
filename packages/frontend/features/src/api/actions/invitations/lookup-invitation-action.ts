import { ApiClient } from "@repo/frontend/utils/api-client";
import { postLookupInvitationEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  InvitationLookup,
  InvitationTokenRequest,
} from "../../../types/api/academies";

export async function lookupInvitationAction(
  data: InvitationTokenRequest,
): Promise<DataResult<InvitationLookup>> {
  const result = await ApiClient.post<InvitationLookup>(
    postLookupInvitationEndpoint(),
    data,
    { guest: true },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
