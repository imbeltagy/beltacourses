import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateCourseModuleDto } from '../../../../src/courses/dto/request/create-course-module.dto';
import { CreateCourseDto } from '../../../../src/courses/dto/request/create-course.dto';
import { ReorderCourseDto } from '../../../../src/courses/dto/request/reorder-course.dto';
import { SetCoursePriceDto } from '../../../../src/courses/dto/request/set-course-price.dto';
import { UpdateCourseDto } from '../../../../src/courses/dto/request/update-course.dto';
import { UpdateLectureDto } from '../../../../src/courses/dto/request/update-lecture.dto';

const ID = '7f0d8a52-6a0e-4b8f-9d0e-0a4b8f3c2d11';

function read<T extends object>(dto: ClassConstructor<T>, body: object) {
  const value = plainToInstance(dto, body);
  const invalid = validateSync(value).map(({ property }) => property);
  return { value, invalid };
}

describe('course requests', () => {
  it('trims a title and cleans a text', () => {
    const { value, invalid } = read(CreateCourseDto, {
      title: ' Algebra\0 ',
      description: 'a\r\nb',
      thumbnail_id: ID,
      introduction: '',
    });

    expect(invalid).toEqual([]);
    expect(value).toMatchObject({ title: 'Algebra', description: 'a\nb' });
    expect(value.introduction).toBeUndefined();
  });

  it('counts a title of spaces as empty, and such a description as none', () => {
    expect(read(CreateCourseModuleDto, { title: '  ' }).invalid).toEqual([
      'title',
    ]);
    expect(
      read(CreateCourseModuleDto, { title: 'M', description: '  ' }).value
        .description,
    ).toBeUndefined();
  });

  it('keeps the indentation at the start of Markdown', () => {
    expect(read(UpdateLectureDto, { content: '    code' }).value.content).toBe(
      '    code',
    );
  });

  it('clears only what may be empty', () => {
    const { value, invalid } = read(UpdateCourseDto, {
      title: null,
      description: null,
      thumbnail_id: null,
      introduction: '',
      intro_video_id: null,
    });

    expect(invalid).toEqual(['title', 'description', 'thumbnail_id']);
    expect(value.introduction).toBeNull();
    expect(
      read(UpdateLectureDto, { content: null, is_demo: null }).invalid,
    ).toEqual(expect.arrayContaining(['content', 'is_demo']));
  });

  it('refuses a price between 0 and $1', () => {
    expect(read(SetCoursePriceDto, { price_cents: 0 }).invalid).toEqual([]);
    expect(read(SetCoursePriceDto, { price_cents: 50 }).invalid).toEqual([
      'price_cents',
    ]);
    expect(read(SetCoursePriceDto, {}).invalid).toEqual(['price_cents']);
  });

  it('checks every id of an order', () => {
    const valid = { modules: [{ id: ID, lecture_ids: [ID] }] };

    expect(read(ReorderCourseDto, valid).invalid).toEqual([]);
    expect(
      read(ReorderCourseDto, { modules: [{ id: ID, lecture_ids: ['x'] }] })
        .invalid,
    ).toEqual(['modules']);
    expect(read(ReorderCourseDto, { modules: [null] }).invalid).toEqual([
      'modules',
    ]);
    for (const modules of [[[]], [[valid.modules[0]]]]) {
      expect(read(ReorderCourseDto, { modules }).invalid).toEqual(['modules']);
    }
  });
});
