import type { CatalogueLecture } from "./catalogue";
import type { FileLink, NamedRef } from "./courses";

/** What the public page of a course and its owner's view of it have in common. */
export type LearnCourse = {
  id: string;
  title: string;
  description: string;
  thumbnail: FileLink;
  author: NamedRef | null;
  academy: NamedRef | null;
  modules: {
    id: string;
    title: string;
    description: string | null;
    lectures: CatalogueLecture[];
  }[];
};
