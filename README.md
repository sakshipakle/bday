# Wide-Screen Interactive Gingham Birthday Website

A **full-bleed, desktop-first (`100vw × 100dvh`)** interactive birthday website inspired by a cozy red-and-white gingham picnic Shin-chan birthday card — spacious cream inner canvas (`max-width: min(1440px, 96vw)`), custom inline SVG characters, Web Audio API background chime loop, and zero broken links.

## How to Run (Zero Setup)
1. Open `c:\Github Projects\bday` in File Explorer.
2. Double-click **`index.html`** (or refresh if it is already open in your browser).

*(Optional local server: run `python -m http.server 8000` in `c:\Github Projects\bday` and visit `http://localhost:8000`.)*

## Where to Drop Photos & Optional MP3
Put your files inside `c:\Github Projects\bday\assets\` and update **`CONFIG`** at the top of [`app.js`](app.js):

| Asset | File Path | `CONFIG` Key |
| :--- | :--- | :--- |
| **PHOTO 1 — Card Photo** (Gift 1A) | Wired to uploaded photo *(or copy to `assets/photo1.jpg`)* | `CONFIG.cardPhoto` |
| **PHOTO 2 – PHOTO 6 — Memories** (Gift 2) | `assets/photo2.jpg` … `assets/photo6.jpg` | `CONFIG.memoryPhotos[0..4].src` |
| **Optional MP3 Track** | `assets/song.mp3` | `CONFIG.audioUrl` |

- Leave any photo as `""` to show cozy built-in SVG illustrations.
- Leave `CONFIG.audioUrl` as `""` to use the built-in Web Audio API melody loop (toggle anytime via **♫ Music On / Muted** in the top-right corner).

## Exact Screen Loop
1. **`gate`** — Wide hero with `"I have made something for you"` + waving character SVG → **YES** (`excited`) or hover/click **NO** (`dare`).
2. **`dare`** — `"HOW DARE YOU!!"` + cheeky butt-dance SVG → **TRY AGAIN** (`gate`).
3. **`excited`** — `"Are you really excited?"` + mouth-covering SVG → **YES** (`gifts`).
4. **`gifts`** — Spacious 3-column Gift Hub with bouncing gift boxes, opened badges, and **`✦ Open Final Wish ✦`** unlocked after all 3 gifts are opened.
5. **Gift 1:** `gift1-card` (wide split: `HAPPY BIRTHDAY` + message | large photo + mini sticker) → **Next →** → `gift1-cake` (`MAKE A WISH` + large interactive cake) → **Next →** returns to **`gifts`**.
6. **Gift 2:** `gift2-memories` (`MEMORIES` + wide 5-photo draped clothesline with gingham bows & tap lightbox) → **Next →** returns to **`gifts`**.
7. **Gift 3:** `gift3-letter` (wide readable lined letter sheet) → **Back to Gifts / Next →** returns to **`gifts`**.
