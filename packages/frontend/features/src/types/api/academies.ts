/** The roles an academy can invite someone as. */
export type InvitableRole = "academy_moderator" | "teacher";

export type InvitingAcademy = {
  id: string;
  name: string;
  logo: { id: string; url: string } | null;
};

export type InvitationTokenRequest = {
  token: string;
};

export type InvitationLookup = {
  academy: InvitingAcademy;
  email: string;
  role: InvitableRole;
  has_account: boolean;
};
