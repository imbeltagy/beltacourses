"use client";

import { useTranslations } from "next-intl";
import { Tabs } from "@repo/frontend/ui";
import { cn } from "@repo/frontend/utils";
import { useQueryState } from "../../hooks/use-query-state";
import type { Academy } from "../../types/api/academies";
import {
  COURSE_STATUSES,
  type ListCoursesQuery,
} from "../../types/api/courses";
import { toOneOf, toUuid } from "../../utils/list-query";
import { ACADEMY_TABS, FIRST_TAB, type AcademyTab } from "./constants";
import { InvitationsTab } from "./invitations/invitations-tab";
import { MembersTab } from "./members/members-tab";
import { OverviewTab } from "./overview/overview-tab";
import type { AcademyAccess, AcademyTabsQuery } from "./types";

export function AcademyTabs({
  academy,
  access,
  query,
  renderCourses,
  createdAt,
  listClassName,
}: {
  academy: Academy;
  access: AcademyAccess;
  query: AcademyTabsQuery;
  /** The courses tab: the two apps manage courses in different ways. */
  renderCourses: (query: ListCoursesQuery) => React.ReactNode;
  /** Shown in the overview. Leave it out when the page header has it. */
  createdAt?: string;
  /** Places the row of tabs: the client app centers it. */
  listClassName?: string;
}) {
  const t = useTranslations("academies.tabs");
  const { setQuery } = useQueryState();
  const isShown: Record<AcademyTab, boolean> = {
    overview: true,
    courses: access.canReadCourses,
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
      author_id: undefined,
    });
  }

  return (
    <Tabs selectedKey={selectedTab} onSelectionChange={selectTab}>
      <Tabs.ListContainer className={cn("w-fit max-w-full", listClassName)}>
        <Tabs.List aria-label={t("label")}>
          {tabs.map((tab) => (
            <Tabs.Tab key={tab} id={tab} className="whitespace-nowrap">
              {t(tab)}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>

      <Tabs.Panel id="overview" className="px-0 pt-4">
        <OverviewTab description={academy.description} createdAt={createdAt} />
      </Tabs.Panel>
      {isShown.courses && (
        <Tabs.Panel id="courses" className="px-0 pt-4">
          {renderCourses({
            page: query.page,
            limit: query.limit,
            search: query.search,
            status: toOneOf(COURSE_STATUSES, query.status),
            author_id: toUuid(query.author_id),
          })}
        </Tabs.Panel>
      )}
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
