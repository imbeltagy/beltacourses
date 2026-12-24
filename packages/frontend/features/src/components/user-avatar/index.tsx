import { LightboxImage } from "@repo/frontend/components/lightbox-image";
import { Avatar } from "@repo/frontend/ui";
import type { User } from "../../types/api/users";
import { initials } from "../../utils/initials";

/** The user's picture, which opens in full on click, or their initials. */
export function UserAvatar({
  user,
  className,
}: {
  user: Pick<User, "name" | "avatar">;
  className?: string;
}) {
  const avatar = (
    <Avatar className={className}>
      {user.avatar && <Avatar.Image src={user.avatar.url} alt="" />}
      <Avatar.Fallback className="text-xs">
        {initials(user.name)}
      </Avatar.Fallback>
    </Avatar>
  );

  if (!user.avatar) return avatar;

  return (
    <LightboxImage
      src={user.avatar.url}
      alt={user.name}
      className="rounded-full"
    >
      {avatar}
    </LightboxImage>
  );
}
