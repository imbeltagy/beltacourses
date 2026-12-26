"use client";

import { useTranslations } from "next-intl";
import { Tabs } from "@repo/frontend/ui";
import { useListOwnedCourses } from "../../../../api/hooks/learning/list-owned-courses-hook";
import { useGetSavedCourseIds } from "../../../../api/hooks/learning/get-saved-course-ids-hook";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { PageWrapper } from "../../../../components/page-wrapper";
import { RequireConfirmedEmail } from "../../../../components/require-confirmed-email";
import { useQueryState } from "../../../../hooks/use-query-state";
import { PurchasedTab } from "./purchased-tab";
import { SavedTab } from "./saved-tab";

type Tab = "purchased" | "saved";

export function MyCoursesContent({ tab }: { tab: Tab }) {
  const t = useTranslations("myCourses");

  return (
    <PageWrapper
      align="center"
      title={t("title")}
      description={t("description")}
    >
      <CourseTabs tab={tab} />
    </PageWrapper>
  );
}

function CourseTabs({ tab }: { tab: Tab }) {
  const t = useTranslations("myCourses");
  const { setQuery } = useQueryState();
  const { data: user } = useGetCurrentUser();
  const { data: savedIds } = useGetSavedCourseIds();
  const owned = useListOwnedCourses({ enabled: user?.confirmed === true });
  const counted = (label: string, count: number | undefined) =>
    count === undefined ? label : t("counted", { label, count });
  const tabs = [
    { id: "purchased", label: counted(t("purchased"), owned.data?.total) },
    { id: "saved", label: counted(t("saved"), savedIds?.length) },
  ];

  return (
    <Tabs
      selectedKey={tab}
      onSelectionChange={(key) =>
        setQuery({ tab: key === "saved" ? "saved" : undefined })
      }
    >
      <Tabs.ListContainer className="bg-secondary mx-auto w-fit max-w-full">
        <Tabs.List aria-label={t("title")} className="w-fit">
          {tabs.map(({ id, label }) => (
            <Tabs.Tab
              key={id}
              id={id}
              className="data-[selected=true]:text-primary-foreground h-10 px-5 whitespace-nowrap"
            >
              {label}
              <Tabs.Indicator className="bg-primary" />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      <Tabs.Panel id="purchased" className="px-0 pt-2">
        {/* Saving needs no confirmed email, but what was bought does. */}
        {user?.confirmed === false ? (
          <RequireConfirmedEmail area="learning">{null}</RequireConfirmedEmail>
        ) : (
          <PurchasedTab list={owned} />
        )}
      </Tabs.Panel>
      <Tabs.Panel id="saved" className="px-0 pt-2">
        <SavedTab savedIds={savedIds} />
      </Tabs.Panel>
    </Tabs>
  );
}
