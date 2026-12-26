import {
  AcademyInvitationStatus,
  AcademyRole,
  Role,
} from '../../src/iam/prisma/generated/enums';
import { CourseStatus } from '../../src/courses/prisma/generated/enums';
import {
  type AcademyInvitation,
  type Academy,
} from '../../src/iam/prisma/generated/client';
import { type Lecture } from '../../src/courses/prisma/generated/client';
import type {
  AcademyMemberWithUser,
  InvitationWithAcademy,
} from '../../src/iam/types/academies.types';
import type { CourseCardRow } from '../../src/courses/types/catalogue.types';
import type { CourseSummary } from '../../src/courses/access/course-access.types';
import type {
  GroupWithRelations,
  UserWithRelations,
} from '../../src/iam/types/auth.types';

const DATE = new Date('2026-08-01T00:00:00.000Z');

/** A user row as the repository returns it — hash and all. */
export const userRow = (
  overrides: Partial<UserWithRelations> = {},
): UserWithRelations => ({
  id: 'user-1',
  email: 'student@beltacourses.com',
  hashed_password: 'hashed',
  name: 'Jane Doe',
  role: Role.student,
  confirmed: false,
  bio: null,
  gender: null,
  date_of_birth: null,
  avatar_id: null,
  avatar_url: null,
  group_id: null,
  group: null,
  created_at: DATE,
  updated_at: DATE,
  deleted_at: null,
  ...overrides,
});

/** A group row as the repository returns it. */
export const groupRow = (
  overrides: Partial<GroupWithRelations> = {},
): GroupWithRelations => ({
  id: 'group-1',
  name: 'Support',
  description: null,
  permissions: [
    {
      id: 'perm-1',
      group_id: 'group-1',
      permission: 'users:read',
      created_at: DATE,
    },
  ],
  _count: { users: 2 },
  created_at: DATE,
  updated_at: DATE,
  ...overrides,
});

/** An academy row as the repository returns it. */
export const academyRow = (overrides: Partial<Academy> = {}): Academy => ({
  id: 'academy-1',
  name: 'Belta Academy',
  description: null,
  logo_id: null,
  logo_url: null,
  created_at: DATE,
  updated_at: DATE,
  ...overrides,
});

/** An academy member row as the repository returns it. */
export const academyMemberRow = (
  overrides: Partial<AcademyMemberWithUser> = {},
): AcademyMemberWithUser => ({
  id: 'member-1',
  academy_id: 'academy-1',
  user_id: 'user-1',
  user: userRow(),
  role: AcademyRole.teacher,
  joined_at: DATE,
  deleted_at: null,
  profit_share: null,
  ...overrides,
});

/** An invitation row as it is looked up by its token. */
export const invitationWithAcademyRow = (
  overrides: Partial<InvitationWithAcademy> = {},
): InvitationWithAcademy => ({
  ...invitationRow(),
  academy: academyRow(),
  ...overrides,
});

/** A pending invitation row that never expires. */
export const invitationRow = (
  overrides: Partial<AcademyInvitation> = {},
): AcademyInvitation => ({
  id: 'invitation-1',
  academy_id: 'academy-1',
  email: 'new@beltacourses.com',
  role: AcademyRole.teacher,
  token_hash: 'token-hash',
  status: AcademyInvitationStatus.pending,
  expires_at: new Date('2999-01-01T00:00:00.000Z'),
  invited_by: 'user-1',
  profit_share: null,
  created_at: DATE,
  updated_at: DATE,
  ...overrides,
});

/** A teacher's own draft, as the access check loads it. */
export const courseRow = (
  overrides: Partial<CourseSummary> = {},
): CourseSummary => ({
  id: 'course-1',
  title: 'Algebra',
  description: 'From zero',
  status: CourseStatus.draft,
  price_cents: null,
  published_at: null,
  closed_at: null,
  thumbnail_id: 'thumbnail-1',
  thumbnail_url: 'https://cdn/thumbnail.png',
  intro_video_id: null,
  author_id: 'user-1',
  academy_id: null,
  created_at: DATE,
  updated_at: DATE,
  deleted_at: null,
  ...overrides,
});

/** A course as the lists of cards load it: three lectures, with a demo. */
export const courseCardRow = (
  overrides: Partial<CourseCardRow> = {},
): CourseCardRow => ({
  ...courseRow(),
  _count: { lectures: 3 },
  lectures: [{ id: 'lecture-1' }],
  ...overrides,
});

export const lectureRow = (overrides: Partial<Lecture> = {}): Lecture => ({
  id: 'lecture-1',
  course_id: 'course-1',
  module_id: 'module-1',
  title: 'Equations',
  description: null,
  content: '',
  is_demo: false,
  position: 0,
  video_id: null,
  created_at: DATE,
  updated_at: DATE,
  ...overrides,
});
