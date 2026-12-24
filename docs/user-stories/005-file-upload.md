Users and staff upload images and documents, and the system keeps a record of each one.

### Delete

Deleting a file is instant: the file just stops being available. The actual removal happens later in
the background, so a request never waits on it. A deleted file can't be recovered after the next
weekly clean-up.

### Unused files

A file that is uploaded but never used by anything saved, such as an image added to a lecture that was never
saved, is removed by the weekly clean-up once it is older than **7 days**.

### Limits

- Images: JPEG, PNG, WebP or GIF, up to 5 MB. SVG is refused because it can carry scripts.
- Videos: see 007.
- The real type of the file is checked, not only its name.

### Several files at once

Courses and lectures can have many images, so uploading or deleting several files is a single request.
