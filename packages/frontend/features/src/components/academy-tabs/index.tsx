"use client";

import { useTranslations } from "next-intl";
import { Tabs } from "@repo/frontend/ui";
import { useQueryState } from "../../hooks/use-query-state";
import type { Academy } from "../../types/api/academies";
import { toOneOf } from "../../utils/list-query";
import { ACADEMY_TABS, FIRST_TAB, type AcademyTab } from "./constants";
import { DetailsTab } from "./details/details-tab";
import { InvitationsTab } from "./invitations/invitations-tab";
import { MembersTab } from "./members/members-tab";
import type { AcademyAccess, AcademyTabsQuery } from "./types";

export function AcademyTabs({
  academy,
  access,
  query,
}: {
  academy: Academy;
  access: AcademyAccess;
  query: AcademyTabsQuery;
}) {
  const t = useTranslations("academies.tabs");
  const { setQuery } = useQueryState();
  const isShown: Record<AcademyTab, boolean> = {
    details: true,
    members: access.canReadMembers,
    invitations: access.canReadInvitations,
  };
  const tabs = ACADEMY_TABS.filter((tab) => isShown[tab]);
  const selectedTab = toOneOf(tabs, query.tab) ?? FIRST_TAB;

  function selectTab(tab: React.Key) {
    if (tab === selectedTab) return;

    // The filters of one tab mean nothing in another.
    setQuery({
      tab: tab === FIRST_TAB ? undefined : String(tab),
      search: undefined,
      role: undefined,
      status: undefined,
    });
  }

  return (
    <Tabs selectedKey={selectedTab} onSelectionChange={selectTab}>
      <Tabs.ListContainer className="w-fit max-w-full">
        <Tabs.List aria-label={t("label")}>
          {tabs.map((tab) => (
            <Tabs.Tab key={tab} id={tab}>
              {tab === "details" && access.canEdit ? t("edit") : t(tab)}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>

      {/* Stays mounted, so unsaved edits survive a look at another tab. */}
      <Tabs.Panel
        id="details"
        shouldForceMount
        className="px-0 pt-4 data-[inert]:hidden"
      >
        <DetailsTab academy={academy} canEdit={access.canEdit} />
      </Tabs.Panel>
      {isShown.members && (
        <Tabs.Panel id="members" className="px-0 pt-4">
          <MembersTab academy={academy} access={access} query={query} />
        </Tabs.Panel>
      )}
      {isShown.invitations && (
        <Tabs.Panel id="invitations" className="px-0 pt-4">
          <InvitationsTab
            academyId={academy.id}
            access={access}
            query={query}
          />
        </Tabs.Panel>
      )}
    </Tabs>
  );
}
