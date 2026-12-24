/** The permissions the admin app asks about, out of the API's catalog. */
export type Permission =
  | "users:update"
  | "users:delete"
  | "academies:read"
  | "academies:update"
  | "academies:read_members"
  | "academies:remove_member"
  | "academies:read_invitations"
  | "academies:send_invitation"
  | "academies:cancel_invitation";
