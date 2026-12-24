import { detectFileType } from '../../../src/storage/utils/file-type.util';

const mp4 = (brand: string) =>
  Buffer.from(`\0\0\0\x20ftyp${brand}\0\0\0\0`, 'latin1');

describe('detectFileType', () => {
  it.each([
    ['image/png', Buffer.from('89504e470d0a1a0a0000000d', 'hex')],
    ['image/jpeg', Buffer.from('ffd8ffe000104a464946', 'hex')],
    ['image/gif', Buffer.from('GIF89a......')],
    ['image/gif', Buffer.from('GIF87a......')],
    ['image/webp', Buffer.from('RIFF\x10\0\0\0WEBPVP8 ', 'latin1')],
    ['video/mp4', mp4('isom')],
    ['video/mp4', mp4('mp42')],
    ['video/mp4', mp4('avc1')],
    ['video/mp4', mp4('M4V ')],
  ])('reads %s', (type, head) => {
    expect(detectFileType(head)).toBe(type);
  });

  it.each([
    ['SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')],
    ['HTML', Buffer.from('<!doctype html><script>')],
    ['PDF', Buffer.from('%PDF-1.7 ....')],
    ['WAV, a RIFF too', Buffer.from('RIFF\x10\0\0\0WAVEfmt ', 'latin1')],
    ['HEIC', mp4('heic')],
    ['AVIF', mp4('avif')],
    ['QuickTime', mp4('qt  ')],
    ['M4A audio', mp4('M4A ')],
    ['a cut PNG', Buffer.from('89504e47', 'hex')],
    ['nothing', Buffer.alloc(0)],
  ])('refuses %s', (_, head) => {
    expect(detectFileType(head)).toBeNull();
  });
});
