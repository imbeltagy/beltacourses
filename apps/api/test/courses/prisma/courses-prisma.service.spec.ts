import { CoursesPrismaService } from '../../../src/courses/prisma/courses-prisma.service';

jest.mock('../../../src/courses/prisma/courses-prisma.constants', () => ({}));

describe('CoursesPrismaService', () => {
  it('fails the start without its own url', () => {
    expect(() => new CoursesPrismaService()).toThrow('COURSES_DATABASE_URL');
  });
});
