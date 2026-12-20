# Wide-Screen Interactive Gingham Birthday Website — Shrushti Ji

A full-bleed, desktop-first (`100vw × 100dvh`) interactive birthday website built with **pure static HTML, CSS, and JavaScript** (no Vite / no build step required), styled as a cozy red-and-white gingham picnic Shin-chan card with Web Audio chimes and a Vercel-ready photo structure.

## Photo Structure (Vercel / Linux Case-Sensitive Ready)

Store all 6 photos with **lowercase filenames** inside `public/photos/`:

```text
public/
└── photos/
    ├── photo1.jpg   # Gift 1A — Birthday Card
    ├── photo2.jpg   # Gift 2  — Memories 1
    ├── photo3.jpg   # Gift 2  — Memories 2
    ├── photo4.jpg   # Gift 2  — Memories 3
    ├── photo5.jpg   # Gift 2  — Memories 4
    └── photo6.jpg   # Gift 2  — Memories 5
```

- `CONFIG` in [`app.js`](app.js) references them as `/photos/photo1.jpg` … `/photos/photo6.jpg` (no `/public/`, no `C:\`, no `file:///`, no backslashes).
- [`vercel.json`](vercel.json) rewrites `/photos/:path*` → `/public/photos/:path*` so pure static hosting on Vercel serves every image cleanly with zero 404s.

## Local Testing (important for `/photos/...` paths)
Opening `index.html` via `file:///` won't resolve root-relative `/photos/...` paths. Run a quick local server instead:

```powershell
cd "c:\Github Projects\bday"
python -m http.server 8000
```
Then open `http://localhost:8000` *(note: locally `python -m http.server` doesn't read `vercel.json`, so for local preview use `npx vercel dev` or test directly after pushing to Vercel).*

## Deploy to Vercel
1. Ensure **Framework Preset** is set to **Other** and **Output Directory** is left blank (`.`).
2. Commit and push `index.html`, `styles.css`, `app.js`, `vercel.json`, and `public/photos/photo1.jpg`–`photo6.jpg`.
3. Vercel serves `index.html` at `/` and maps `/photos/photo1.jpg` → `public/photos/photo1.jpg` automatically.
