import { rm } from 'node:fs/promises';
import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  type INestApplication,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  IMAGE_LIST_UPLOAD,
  AVATAR_UPLOAD,
  FORWARDED_IMAGE_UPLOAD,
  VIDEO_UPLOAD,
} from '../../src/storage/upload.options';

@Controller()
class UploadController {
  @Post('forwarded')
  @UseInterceptors(FileInterceptor('file', FORWARDED_IMAGE_UPLOAD))
  forwarded() {}

  @Post('avatar')
  @UseInterceptors(FileInterceptor('file', AVATAR_UPLOAD))
  avatar() {}

  @Post('images')
  @UseInterceptors(FilesInterceptor('files', 10, IMAGE_LIST_UPLOAD))
  images() {}

  @Post('video')
  @UseInterceptors(FileInterceptor('file', VIDEO_UPLOAD))
  video(@UploadedFile() file: Express.Multer.File) {
    return rm(file.path);
  }
}

describe('multipart limits', () => {
  let app: INestApplication;
  let url: string;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      controllers: [UploadController],
    }).compile();
    app = fixture.createNestApplication();
    await app.listen(0);
    url = await app.getUrl();
  });

  afterAll(() => app.close());

  const send = async (
    path: string,
    fields: string[],
    [field, files]: [string, number],
  ) => {
    const form = new FormData();
    fields.forEach((value, i) => form.append(`field${i}`, value));
    for (let i = 0; i < files; i += 1) {
      form.append(field, new Blob(['data']), 'a.bin');
    }
    const response = await fetch(`${url}/${path}`, {
      method: 'POST',
      body: form,
    });
    return response.status;
  };

  it('takes requests up to the limits', async () => {
    await expect(send('forwarded', ['id', 'name'], ['file', 1])).resolves.toBe(
      201,
    );
    await expect(send('avatar', [], ['file', 1])).resolves.toBe(201);
    await expect(send('images', [], ['files', 10])).resolves.toBe(201);
    await expect(send('video', [], ['file', 1])).resolves.toBe(201);
  });

  it.each([
    ['too many fields', 'forwarded', ['a', 'b', 'c'], ['file', 1]],
    ['a field beside an avatar', 'avatar', ['x'], ['file', 1]],
    ['a second avatar', 'avatar', [], ['file', 2]],
    ['too many images', 'images', [], ['files', 11]],
    ['a field beside images', 'images', ['x'], ['files', 1]],
    ['a second video', 'video', [], ['file', 2]],
    ['a field beside a video', 'video', ['x'], ['file', 1]],
  ] as const)('refuses %s', async (_, path, fields, file) => {
    await expect(send(path, [...fields], [...file])).resolves.toBe(400);
  });
});
