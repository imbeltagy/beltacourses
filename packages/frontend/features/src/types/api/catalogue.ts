import type { PaginationQuery } from "./common";
import type { FileLink, NamedRef } from "./courses";

export type CatalogueCourse = {
  id: string;
  title: string;
  description: string;
  thumbnail: FileLink;
  price_cents: number;
  published_at: string;
  lecture_count: number;
  /** At least one lecture is a demo. */
  has_free_demo: boolean;
  author: NamedRef | null;
  academy: NamedRef | null;
};

export type CatalogueLecture = {
  id: string;
  title: string;
  is_demo: boolean;
  has_video: boolean;
};

export type CatalogueCourseDetails = CatalogueCourse & {
  introduction: string | null;
  has_intro_video: boolean;
  modules: {
    id: string;
    title: string;
    description: string | null;
    lectures: CatalogueLecture[];
  }[];
};

export type CatalogueTeacher = {
  id: string;
  name: string;
  avatar: FileLink | null;
  bio: string | null;
  courses_count: number;
};

export type CatalogueAcademy = {
  id: string;
  name: string;
  description: string | null;
  logo: FileLink | null;
  courses_count: number;
};

export type CatalogueAcademyDetails = CatalogueAcademy & {
  teachers: Pick<CatalogueTeacher, "id" | "name" | "avatar">[];
};

export type SearchQuery = PaginationQuery & { search?: string };

/** Prices are US cents, dates are `YYYY-MM-DD` in UTC and inclusive. */
export type CourseSearchQuery = SearchQuery & {
  price_min?: number;
  price_max?: number;
  published_from?: string;
  published_to?: string;
  author_id?: string;
  academy_id?: string;
};
