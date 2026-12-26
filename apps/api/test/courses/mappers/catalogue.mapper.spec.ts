import { CatalogueMapper } from '../../../src/courses/mappers/catalogue.mapper';
import { academyRow, courseRow, lectureRow } from '../../helpers/rows';

const DATE = new Date('2026-08-01T00:00:00.000Z');
const names = { author: { id: 'user-1', name: 'Jane' }, academy: null };
const course = {
  ...courseRow({ price_cents: 100, published_at: DATE, status: 'published' }),
  ...names,
  lecture_count: 3,
  has_free_demo: true,
};
const meta = { total: 1, page: 1, limit: 20 };
const plain = (value: object) => JSON.parse(JSON.stringify(value)) as unknown;
const card = {
  id: 'course-1',
  title: 'Algebra',
  description: 'From zero',
  thumbnail: { id: 'thumbnail-1', url: 'https://cdn/thumbnail.png' },
  price_cents: 100,
  published_at: DATE.toISOString(),
  lecture_count: 3,
  has_free_demo: true,
  ...names,
};
const profile = {
  id: 'user-1',
  name: 'Jane',
  bio: 'About',
  avatar_id: null,
  avatar_url: null,
  email: 'hidden@example.com',
};

describe('CatalogueMapper', () => {
  it('shows a course without its management fields', () => {
    const page = CatalogueMapper.toCourseListDto({ data: [course], meta });

    expect(plain(page.data[0] as object)).toEqual(card);
  });

  it('outlines a course without content, descriptions or video ids', () => {
    const dto = CatalogueMapper.toCourseDto({
      ...course,
      introduction: 'Hi',
      intro_video_id: 'video-1',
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
            lectureRow({
              content: 'secret',
              description: 'secret',
              video_id: 'video-2',
            }),
          ],
        },
      ],
    });

    expect(plain(dto)).toEqual({
      ...card,
      introduction: 'Hi',
      has_intro_video: true,
      modules: [
        {
          id: 'module-1',
          title: 'M',
          description: null,
          lectures: [
            {
              id: 'lecture-1',
              title: 'Equations',
              is_demo: false,
              has_video: true,
            },
          ],
        },
      ],
    });
  });

  it('never gives the email of a teacher', () => {
    const page = CatalogueMapper.toTeacherListDto({
      data: [{ ...profile, courses_count: 1 }],
      meta,
    });
    const one = CatalogueMapper.toTeacherDto({
      ...profile,
      courses_count: 1,
    });

    expect(plain(page.data[0] as object)).not.toHaveProperty('email');
    expect(plain(one)).toEqual({
      id: 'user-1',
      name: 'Jane',
      bio: 'About',
      avatar: null,
      courses_count: 1,
    });
  });

  it('shows an academy with its logo, count and teachers', () => {
    const academy = {
      ...academyRow({ logo_id: 'file-1', logo_url: 'https://cdn/x.png' }),
      courses_count: 2,
    };
    const expected = {
      id: 'academy-1',
      name: 'Belta Academy',
      description: null,
      logo: { id: 'file-1', url: 'https://cdn/x.png' },
      courses_count: 2,
    };

    const page = CatalogueMapper.toAcademyListDto({ data: [academy], meta });
    const one = CatalogueMapper.toAcademyDto({
      ...academy,
      teachers: [profile],
    });

    expect(plain(page.data[0] as object)).toEqual(expected);
    expect(plain(one)).toEqual({
      ...expected,
      teachers: [{ id: 'user-1', name: 'Jane', avatar: null }],
    });
  });
});
