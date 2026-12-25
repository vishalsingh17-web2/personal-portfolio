# Vishal's Portfolio

A developer portfolio with two views on large screens. **Desktop** is a full page with experience, projects, about and contact. **Mobile** is an interactive 3D phone with the portfolio navigable inside it, and has its own address: `/?view=mobile`. Below 1024px the phone UI fills the screen directly.

Each phone screen has its own address: `/experience`, `/projects`, `/resume`, `/about`, `/education` and `/contact`. The build writes a page for each one (`scripts/prerender.mjs`), with its own text, title and description, and the desktop page opens the matching section. Add a new screen in `src/lib/route.ts`, and in `public/sitemap.xml` if search engines should list it.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Three.js** / **React Three Fiber** — 3D phone, modelled in Blender and loaded as an optimized GLB
- **Framer Motion** — page transitions, spring animations, micro-interactions
- **Tailwind CSS** + **Radix UI** — styling and primitives
- **Vercel Analytics** — usage tracking

## Features

- Desktop / Mobile switch; Three.js loads only when the Mobile view is opened
- Desktop page that moves with the scroll: a Blender phone that turns to its lit screen, a small Blender scene that acts out each work statement, projects with parallax, full details in dialogs, and a playable chess puzzle
- Native scrolling throughout; with reduced motion the page is still
- Original 3D phone with a titanium frame, polished edges, antenna bands and side buttons
- Flat CSS phone with the same content when WebGL or the 3D files are unavailable
- Interactive HTML overlay (portfolio content) synchronized with the 3D phone geometry
- Mouse-tracked spotlight and phone motion on desktop; rendering settles when idle and pauses in hidden tabs
- Lightweight CSS star field background
- iOS Settings-style grouped navigation, large titles, edge-swipe back, and reduced-motion-aware transitions
- Sections: About, Experience, Projects, Education, Resume, Contact
- View projects action in the Mobile view that opens the phone’s Projects screen
- The first screen is in the built HTML, so it shows before any code loads, and the phone screens can be read without JavaScript
- iOS status bar with live clock on the showcase phone; real phones keep their own
- Direct social links, email actions, and clipboard copy feedback
- Fully responsive — mobile shows the phone UI fullscreen without downloading Three.js; desktop loads the 3D scene separately

## Getting Started

Requires **Node.js 26.13.0 LTS** and **pnpm 8.15.7**. The runtime is pinned in `.nvmrc` and `.node-version`.

```bash
nvm install
nvm use
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Build for production (includes a check that 3D dependencies stay out of the mobile bundle):

```bash
pnpm build
pnpm preview
```

## 3D model

`blender/build_device.py` generates `blender/device.blend` and the desktop model in `public/models/hero/hero-device.glb`. Edit the script and rerun it with Blender 5.3 rather than editing the outputs by hand, because it overwrites them. On macOS:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python-exit-code 1 --python blender/build_device.py -- --screen blender/screens/overview.png
```

`--screen` puts a capture of the phone UI on the model's display. Retake the capture when that UI changes.

`blender/build_scenes.py` renders the desktop page's pictures into `public/images/` from that file: one still for each project plus chess, and frame sequences (`turn` for the opening, and one for each statement in `story.ts`) that `src/components/site/Sequence.tsx` plays as the page scrolls. Run it the same way; add `-- --only turn,calendar` to render some of them, or `-- --draft /some/folder` for quick half-size drafts.

Browsers that can read AVIF get twice as many frames (117 for each statement, 189 for the opening) and AVIF versions of the stills; the WebP ones stay as the fallback. To make them, render to another folder and convert it (needs ffmpeg with SVT-AV1). The opening is see-through, so render `turn` with `--steps 189` and add `clear` to the second command:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python-exit-code 1 --python blender/build_scenes.py -- --only calendar --out /some/folder --steps 117 --quality 100
scripts/frames-to-avif.sh /some/folder/calendar public/images/calendar
```

Browsers keep scene frames for a year (`vercel.json`), so raise `VERSION` in `Sequence.tsx` whenever a scene is rendered again.

## Customisation

All content lives in `src/data/portfolio-data.ts` — update `personalInfo`, `experiences`, `projects`, `skillGroups`, and `education` there. The desktop page's short summaries and the picture for each role and project are in `src/components/site/story.ts`, matched by company name and project title; its other copy is in `src/components/site/PortfolioSite.tsx`.

`public/og-image.png` (1200 x 630) is the picture shown when the site is shared, and `public/images/vishal.jpg` is the portrait.

Place your resume PDF at `public/resume.pdf` to enable the Resume screen download/view buttons.
