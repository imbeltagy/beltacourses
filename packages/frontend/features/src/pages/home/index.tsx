import { getTranslations } from "next-intl/server";
import { CircleCheck, CreditCard, Play } from "lucide-react";
import { NARROW_PAGE_WIDTH } from "../../configs/page-width";
import { Hero } from "./components/hero";
import { NewestCourses } from "./components/newest-courses";
import { TeachInvitation } from "./components/teach-invitation";

const PROMISES = [
  { id: "payOnce", icon: CreditCard },
  { id: "try", icon: Play },
  { id: "keep", icon: CircleCheck },
] as const;

export default async function HomePage() {
  const t = await getTranslations("home");

  return (
    <main className="flex-1">
      <Hero />
      <NewestCourses />
      <section className="bg-highlight-soft px-4 py-14 sm:px-6">
        <ul
          className={`mx-auto grid gap-10 text-center md:grid-cols-3 ${NARROW_PAGE_WIDTH}`}
        >
          {PROMISES.map(({ id, icon: Icon }) => (
            <li key={id} className="flex flex-col items-center gap-2">
              <Icon aria-hidden className="text-primary size-7" />
              <h2 className="text-lg font-semibold">{t(`${id}Title`)}</h2>
              <p className="text-muted text-sm">{t(`${id}Body`)}</p>
            </li>
          ))}
        </ul>
      </section>
      <TeachInvitation />
    </main>
  );
}
