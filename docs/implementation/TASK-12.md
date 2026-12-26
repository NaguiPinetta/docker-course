# TASK-12: Publish on GitHub Pages, with the videos served by the site

**Owner (2026-12-26):** "yes, publish Docker and API Design once they're ready."

1. Small copies of the 87 lesson videos (1080p, H.264 CRF 29, mono AAC 64 kbps), each checked against its original, attached to the
   `videos-v1` release. No video goes into git; the originals stay with the author.
2. `app/media-pages.json` lists the lessons and the SHA-256 of each file. The Pages workflow downloads the files, checks them and puts them in
   the site's `media/` folder, because files played straight from a release do not play in Chrome on phones. The workflow stops if the site
   is larger than 950 MB (GitHub Pages allows 1 GB).
3. Before the repo is made public: tests, publish guard on the tree and the whole history, gitleaks, and a read of every changed line.
4. After: every video on the live site is checked for type, size and skipping.
