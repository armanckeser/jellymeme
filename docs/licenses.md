# Software licenses

| Component | License | How Jellymeme uses the component |
| --- | --- | --- |
| [FFmpeg](https://ffmpeg.org/legal.html) | GPL-2.0-or-later | Debian's package in the Docker image, built with GPL parts such as x264. `ffmpeg-static` (GPL-3.0-or-later) is for local development. |
| [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) | Apache-2.0 | Downloaded on the first run |
| [transformers.js](https://github.com/huggingface/transformers.js) | Apache-2.0 | npm |
| [sqlite-vec](https://github.com/asg017/sqlite-vec) | MIT or Apache-2.0 | npm |
| [DejaVu fonts](https://dejavu-fonts.github.io/License.html) | Bitstream Vera license | Captions; Debian package in the Docker image |
| [libvips](https://github.com/libvips/libvips), through [sharp](https://github.com/lovell/sharp) | LGPL-3.0-or-later (sharp is Apache-2.0) | npm |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), [Next.js](https://github.com/vercel/next.js), React | MIT | npm |

The two comment threads in `src/lib/montage/*.fixture.txt` copy the layout of a real Reddit thread, because the parser has to cope with that layout. Every name and comment in them is invented.
