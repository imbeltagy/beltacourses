import {
  BookOpen,
  Building2,
  Home,
  Percent,
  ReceiptText,
  RotateCcw,
  Shield,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "../../types/api/permissions";

/**
 * Labels are message keys under `nav.items` / `nav.headings`, not strings —
 * this file is data and the components translate.
 *
 * Flat by design — the original had no nesting, no collapsible groups, and
 * three items. `heading` renders a divider with a caption in the full rail and
 * collapses to a dot in the mini one.
 */
export type NavItem = {
  path: string;
  id:
    | "home"
    | "users"
    | "groups"
    | "academies"
    | "courses"
    | "purchases"
    | "refunds"
    | "fees";
  icon: LucideIcon;
  /**
   * Highlight the item for any path beneath it, not just an exact match.
   * Off for `/`, or it would match everything.
   */
  matchNested?: boolean;
  /** The item is shown only to an admin who holds it. */
  permission?: Permission;
};

export type NavSection = {
  heading?: "administration" | "finance";
  items: NavItem[];
};

export const navigation: NavSection[] = [
  {
    items: [{ path: "/", id: "home", icon: Home }],
  },
  {
    heading: "administration",
    items: [
      { path: "/users", id: "users", icon: Users, matchNested: true },
      { path: "/groups", id: "groups", icon: Shield, matchNested: true },
      {
        path: "/academies",
        id: "academies",
        icon: Building2,
        matchNested: true,
        permission: "academies:read",
      },
      {
        path: "/courses",
        id: "courses",
        icon: BookOpen,
        matchNested: true,
        permission: "courses:read",
      },
    ],
  },
  {
    heading: "finance",
    items: [
      {
        path: "/purchases",
        id: "purchases",
        icon: ReceiptText,
        matchNested: true,
        permission: "purchases:read",
      },
      {
        path: "/refunds",
        id: "refunds",
        icon: RotateCcw,
        matchNested: true,
        permission: "refunds:read",
      },
      {
        path: "/fees",
        id: "fees",
        icon: Percent,
        matchNested: true,
        permission: "fees:update",
      },
    ],
  },
];
