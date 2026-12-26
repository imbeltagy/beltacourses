"use client";

import type { LearnCourse } from "../../../../types/api/learn-course";
import { CourseCrumbs } from "./course-crumbs";
import { CourseOwner } from "./course-owner";

/** The brand band with what the course is, a card that overlaps it, and the rest below. */
export function CourseLayout({
  course,
  aside,
  children,
}: {
  course: LearnCourse;
  aside: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 pb-16 lg:grid lg:grid-cols-[minmax(1.5rem,1fr)_minmax(0,51rem)_20rem_minmax(1.5rem,1fr)] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(1.5rem,1fr)_minmax(0,51rem)_24rem_minmax(1.5rem,1fr)]">
      <header className="bg-brand text-brand-foreground px-4 pt-8 pb-28 [--focus:var(--highlight)] sm:px-6 lg:col-span-full lg:row-start-1 lg:grid lg:grid-cols-subgrid lg:px-0 lg:pt-10 lg:pb-20">
        <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:pe-8 xl:pe-16">
          <CourseCrumbs title={course.title} />
          <h1 className="text-4xl leading-tight font-bold wrap-anywhere md:text-[3.375rem] md:leading-tight">
            {course.title}
          </h1>
          <p className="text-brand-muted wrap-anywhere">
            <bdi>{course.description}</bdi>
          </p>
          <CourseOwner course={course} />
        </div>
      </header>
      <aside className="bg-card relative mx-4 -mt-20 self-start overflow-hidden rounded-2xl border shadow-xl sm:mx-auto sm:max-w-md lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mt-10 lg:max-w-none">
        {aside}
      </aside>
      <div className="flex min-w-0 flex-col gap-10 px-4 pt-10 sm:px-6 lg:col-start-2 lg:row-start-2 lg:ps-0 lg:pe-8 xl:pe-16">
        {children}
      </div>
    </main>
  );
}
