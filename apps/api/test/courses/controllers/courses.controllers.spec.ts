import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type {
  AuthOptions,
  RequestUser,
} from '../../../src/iam/types/auth.types';
import { AcademyCoursesController } from '../../../src/courses/controllers/academy-courses.controller';
import { CourseModulesController } from '../../../src/courses/controllers/course-modules.controller';
import { CoursesController } from '../../../src/courses/controllers/courses.controller';
import { LecturesController } from '../../../src/courses/controllers/lectures.controller';
import type { CoursesService } from '../../../src/courses/modules/course/courses.service';
import { AcademyRole, Role } from '@repo/db';
import { courseRow } from '../../helpers/rows';

type Controller = { prototype: object };

const authOf = ({ prototype }: Controller, method: string) =>
  Reflect.getMetadata(
    AUTH_OPTIONS_KEY,
    (prototype as Record<string, object>)[method] as object,
  ) as AuthOptions;

const byCourse = { courses: { param: 'courseId' } };
const byModule = { courses: { param: 'moduleId', of: 'module' } };
const byLecture = { courses: { param: 'lectureId', of: 'lecture' } };

describe('access to courses', () => {
  it.each([
    [CoursesController, 'getById', 'courses:read', byCourse],
    [CoursesController, 'update', 'courses:update', byCourse],
    [CoursesController, 'setPrice', 'courses:set_price', byCourse],
    [CoursesController, 'delete', 'courses:delete', byCourse],
    [CoursesController, 'getIntroVideo', 'courses:read_content', byCourse],
    [CourseModulesController, 'create', 'courses:update', byCourse],
    [CourseModulesController, 'reorder', 'courses:update', byCourse],
    [CourseModulesController, 'update', 'courses:update', byModule],
    [CourseModulesController, 'delete', 'courses:update', byModule],
    [LecturesController, 'create', 'courses:update', byModule],
    [LecturesController, 'getById', 'courses:read_content', byLecture],
    [LecturesController, 'getVideo', 'courses:read_content', byLecture],
    [LecturesController, 'update', 'courses:update', byLecture],
    [LecturesController, 'delete', 'courses:update', byLecture],
    [
      AcademyCoursesController,
      'list',
      'academies:read_courses',
      { academies: { param: 'academyId' } },
    ],
    [
      CoursesController,
      'create',
      'academies:create_course',
      { academies: { body: 'academy_id', otherwise: Role.teacher } },
    ],
  ])('%p %s needs %s', (controller, method, permissions, access) => {
    expect(authOf(controller, method)).toEqual({ permissions, access });
  });
});

describe('CoursesController', () => {
  it('tells the caller what they may do with the course', async () => {
    const course = courseRow({ academy_id: 'academy-1' });
    const service = {
      findDetails: jest.fn().mockResolvedValue({ ...course, modules: [] }),
    };
    const controller = new CoursesController(
      service as unknown as CoursesService,
    );

    const dto = await controller.getById(
      {
        id: 'user-1',
        role: Role.teacher,
        permissions: [],
      } as unknown as RequestUser,
      { course, is_author: true, role: AcademyRole.teacher },
    );

    expect(service.findDetails).toHaveBeenCalledWith('course-1');
    expect(dto.permissions).toEqual([
      'courses:read',
      'courses:read_content',
      'courses:update',
    ]);
  });
});
