import { CourseMapper } from '../../../src/courses/mappers/course.mapper';
import { LectureMapper } from '../../../src/courses/mappers/lecture.mapper';
import { courseRow, lectureRow } from '../../helpers/rows';

const DATE = new Date('2026-08-01T00:00:00.000Z');
const course = {
  ...courseRow(),
  author: { id: 'user-1', name: 'Jane', email: 'hidden' },
  academy: null,
};
const listed = {
  ...course,
  _count: { lectures: 3 },
  lecture_count: 3,
  permissions: ['courses:read' as const],
};

describe('CourseMapper', () => {
  it('nests the thumbnail and hides internal columns', () => {
    const dto = CourseMapper.toDto(course);

    expect(dto).toMatchObject({
      id: 'course-1',
      thumbnail: { id: 'thumbnail-1', url: 'https://cdn/thumbnail.png' },
      author: { id: 'user-1', name: 'Jane' },
      academy: null,
    });
    expect(dto.author).not.toHaveProperty('email');
    expect(dto).not.toHaveProperty('deleted_at');
    expect(dto).not.toHaveProperty('author_id');
  });

  it('maps a page', () => {
    const dto = CourseMapper.toListDto({
      data: [listed],
      meta: { total: 1, page: 1, limit: 20 },
    });

    expect(dto.meta).toMatchObject({ total: 1, page: 1, limit: 20 });
    expect(dto.data[0]).toMatchObject({
      title: 'Algebra',
      lecture_count: 3,
      permissions: ['courses:read'],
    });
  });

  it('outlines the lectures without their content', () => {
    const dto = CourseMapper.toDetailsDto(
      {
        ...course,
        introduction: 'Hi',
        published_at: DATE,
        modules: [
          {
            id: 'module-1',
            course_id: 'course-1',
            title: 'M',
            description: null,
            position: 0,
            created_at: DATE,
            updated_at: DATE,
            lectures: [
              lectureRow({ content: 'secret', video_id: 'video-1' }),
              lectureRow({ id: 'lecture-2' }),
            ],
          },
        ],
      },
      ['courses:read'],
      { missing_to_publish: ['price'], empty_lecture_ids: ['lecture-2'] },
    );

    expect(dto.missing_to_publish).toEqual(['price']);
    expect(dto.empty_lecture_ids).toEqual(['lecture-2']);

    expect(dto.permissions).toEqual(['courses:read']);
    expect(dto.introduction).toBe('Hi');
    expect(dto).toMatchObject({ published_at: DATE, closed_at: null });
    expect(dto.modules[0]?.lectures.map((lecture) => ({ ...lecture }))).toEqual(
      [
        {
          id: 'lecture-1',
          title: 'Equations',
          description: null,
          is_demo: false,
          has_video: true,
        },
        {
          id: 'lecture-2',
          title: 'Equations',
          description: null,
          is_demo: false,
          has_video: false,
        },
      ],
    );
  });

  it('maps a playback url', () => {
    const playback = { url: 'https://signed', expires_at: DATE };

    expect({ ...CourseMapper.toPlaybackUrlDto(playback) }).toEqual(playback);
  });
});

describe('LectureMapper', () => {
  it('includes the content and hides the position', () => {
    const dto = LectureMapper.toDto(lectureRow({ content: 'text' }));

    expect(dto).toMatchObject({ id: 'lecture-1', content: 'text' });
    expect(dto).not.toHaveProperty('position');
  });
});
