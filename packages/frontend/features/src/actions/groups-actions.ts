import { ApiClient } from "@repo/frontend/utils/api-client";
import {
  deleteGroupByIdEndpoint,
  getGroupByIdEndpoint,
  getGroupPermissionsEndpoint,
  getGroupsListEndpoint,
  patchGroupByIdEndpoint,
  postCreateGroupEndpoint,
  putUserGroupEndpoint,
} from "../configs/endpoints";
import type { ActionResult, DataResult } from "../types/action";
import type {
  CreateGroupInput,
  Group,
  ListGroupsQuery,
  ListGroupsResponse,
  PermissionCatalog,
  UpdateGroupInput,
} from "../types/api/groups";
import type { User } from "../types/api/users";

export async function listGroupsAction(
  query: ListGroupsQuery = {},
): Promise<DataResult<ListGroupsResponse>> {
  const result = await ApiClient.get<ListGroupsResponse>(
    getGroupsListEndpoint(),
    {
      queries: { ...query },
      cache: "no-store",
    },
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}

export async function getGroupAction(id: string): Promise<DataResult<Group>> {
  const result = await ApiClient.get<Group>(getGroupByIdEndpoint(id), {
    cache: "no-store",
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}

export async function getPermissionCatalogAction(): Promise<
  DataResult<PermissionCatalog>
> {
  const result = await ApiClient.get<PermissionCatalog>(
    getGroupPermissionsEndpoint(),
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}

export async function createGroupAction(
  input: CreateGroupInput,
): Promise<DataResult<Group>> {
  const result = await ApiClient.post<Group>(postCreateGroupEndpoint(), input);

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}

export async function updateGroupAction(
  id: string,
  input: UpdateGroupInput,
): Promise<DataResult<Group>> {
  const result = await ApiClient.patch<Group>(
    patchGroupByIdEndpoint(id),
    input,
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}

export async function deleteGroupAction(id: string): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteGroupByIdEndpoint(id));

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true };
}

export async function assignUserToGroupAction(
  groupId: string,
  userId: string,
): Promise<DataResult<User>> {
  const result = await ApiClient.put<User>(putUserGroupEndpoint(userId), {
    group_id: groupId,
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
