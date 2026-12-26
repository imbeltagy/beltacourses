import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { SearchBox } from "../../../components/search-box";
import { SEARCH_TYPES, searchPath } from "../../../utils/search-query";
import { HeroCovers } from "./hero-covers";

export function Hero() {
  const t = useTranslations("home");
  const tSearch = useTranslations("search");

  return (
    <section className="bg-secondary relative px-4 py-16 sm:px-6 md:py-24">
      <HeroCovers />
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <h1 className="text-4xl leading-tight font-bold text-balance md:text-[3.375rem] md:leading-[1.2]">
          {t("title")}
        </h1>
        <p className="text-muted">{t("intro")}</p>
        <SearchBox
          initialText=""
          emptyHref={searchPath({})}
          submitLabel={tSearch("open")}
          className="w-full max-w-[40rem] text-start"
          inputClassName="bg-card h-15 rounded-2xl pe-28"
        />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="text-muted text-sm max-sm:w-full">
            {t("orBrowse")}
          </span>
          {SEARCH_TYPES.map((type) => (
            <Link
              key={type}
              href={searchPath({ types: [type] })}
              className={buttonVariants({ variant: "outline" })}
            >
              {tSearch(type)}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
