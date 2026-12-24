Users and staff upload images and documents, and the system keeps a record of each one.

### Delete

Deleting a file is instant: the file just stops being available. The actual removal happens later in
the background, so a request never waits on it. A deleted file can't be recovered after it is
removed. A file deleted less than an hour before a clean-up is removed by the one after.

### Unused files

A file that is uploaded but never used by anything saved, such as an image added to a lecture that was never
saved, stops being available at the first weekly clean-up after it is **7 days** old, and the clean-up
after that removes it. A file that something saved in the meantime is never removed.

### Limits

- Images: JPEG, PNG, WebP or GIF, up to 5 MB. SVG is refused because it can carry scripts.
- Videos: see 007.
- The real type of the file is checked, not only its name.

### Several files at once

Courses and lectures can have many images, so uploading or deleting several files is a single request.
