import { Avatar } from "@repo/frontend/ui";
import { initials } from "../../utils/initials";

export function IdentityItem({
  name,
  imageUrl,
  detail,
}: {
  name: string;
  imageUrl: string | undefined;
  detail: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border p-2">
      <Avatar size="sm">
        {imageUrl && <Avatar.Image src={imageUrl} alt="" />}
        <Avatar.Fallback className="text-xs">{initials(name)}</Avatar.Fallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium wrap-anywhere">{name}</p>
        <p className="text-muted text-xs wrap-anywhere">{detail}</p>
      </div>
    </div>
  );
}
