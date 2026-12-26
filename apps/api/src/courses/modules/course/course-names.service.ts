import { Injectable } from '@nestjs/common';
import type { Course } from '../../prisma/generated/client';
import { AcademiesFacade } from '../../../iam/academies.facade';
import { IamFacade } from '../../../iam/iam.facade';
import type { CourseNames, NamedRef } from '../../types/courses.types';

type CourseRefs = Pick<Course, 'author_id' | 'academy_id'>;

/** Loads the names that other modules own, with one question to each for a whole list. */
@Injectable()
export class CourseNamesService {
  constructor(
    private readonly iam: IamFacade,
    private readonly academies: AcademiesFacade,
  ) {}

  async loadFor(
    courses: CourseRefs[],
  ): Promise<(course: CourseRefs) => CourseNames> {
    const [authors, academies] = await Promise.all([
      findNames(
        courses.map((course) => course.author_id),
        (ids) => this.iam.findUserNames(ids),
      ),
      findNames(
        courses.map((course) => course.academy_id),
        (ids) => this.academies.findNames(ids),
      ),
    ]);
    return (course) => ({
      author: toRef(course.author_id, authors),
      academy: toRef(course.academy_id, academies),
    });
  }
}

async function findNames(
  ids: (string | null)[],
  find: (ids: string[]) => Promise<{ id: string; name: string }[]>,
): Promise<Map<string, string>> {
  const known = [...new Set(ids.filter((id) => id !== null))];
  if (known.length === 0) return new Map();

  const rows = await find(known);
  return new Map(rows.map(({ id, name }) => [id, name]));
}

function toRef(id: string | null, names: Map<string, string>): NamedRef | null {
  return id === null ? null : { id, name: names.get(id) ?? null };
}
