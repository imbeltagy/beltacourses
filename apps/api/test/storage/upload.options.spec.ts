import {
  Controller,
  Post,
  UseInterceptors,
  type INestApplication,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { IMAGE_UPLOAD } from '../../src/storage/upload.options';

@Controller()
class UploadController {
  @Post('form')
  @UseInterceptors(FileInterceptor('avatar', IMAGE_UPLOAD))
  form() {}
}

describe('multipart limits of a sign-up form', () => {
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

  const send = async (fields: string[]) => {
    const form = new FormData();
    fields.forEach((value, i) => form.append(`field${i}`, value));
    form.append('avatar', new Blob(['data']), 'a.bin');
    const response = await fetch(`${url}/form`, { method: 'POST', body: form });
    return response.status;
  };

  it('takes a file and fields up to the limits', async () => {
    // 1000 characters of 4 bytes, and as many line breaks as a form sends.
    const longest = ['😀'.repeat(1000), '\r\n'.repeat(1000)];

    await expect(
      send([...longest, ...Array<string>(18).fill('x')]),
    ).resolves.toBe(201);
  });

  it.each([
    ['too many fields', Array<string>(21).fill('x')],
    ['a field too long', ['x'.repeat(16 * 1024 + 1)]],
  ])('refuses %s', async (_, fields) => {
    await expect(send(fields)).resolves.toBe(400);
  });
});
