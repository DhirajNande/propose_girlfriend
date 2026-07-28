# The Journey — Dhiraj Nande's Interactive Portfolio

A cinematic, scroll-driven portfolio site. No frameworks — plain HTML/CSS/JS with GSAP + ScrollTrigger for
animation and Lenis for smooth scrolling. Built scene-by-scene to read like a side-scrolling narrative of
Dhiraj's career, from education through his current role at Amdocs.

**Live:** http://34.228.13.250/ (EC2, nginx, no domain/HTTPS yet)

## Stack

- Plain HTML / CSS / JS — no build step, no framework
- GSAP 3.12.5 + ScrollTrigger (CDN, cdnjs)
- Lenis 1.1.13 (CDN, unpkg) for smooth scroll, wired into GSAP's ticker
- No Three.js, no Lottie in use yet (kept as optional per original spec; `assets/lottie/` exists but is empty)

## File structure

```
my_resume/
  index.html          all 13 scenes, semantic sections, <template> for the character SVG
  css/style.css        design tokens, parallax layers, per-scene styling, responsive breakpoints
  js/script.js          Lenis/GSAP wiring, generic scene engine, character, skills, counters, finale
  assets/
    dhiraj-nande-resume.pdf   real resume, wired to both "Download Resume" buttons
    images/ icons/ lottie/    empty, placeholders for future use
    audio/                    empty — SFX <audio> tags in index.html point here but files don't exist yet
                              (playback fails silently by design, see script.js playSfx())
```

Repo root is `/home/dhiraj/dte` (remote: `github.com/DhirajNande/propose_girlfriend`, branch `main`). Note the
repo root also contains unrelated `propose-vaishnavi*.html` files (a different project) — only `my_resume/`
and `.github/workflows/deploy.yml` belong to this portfolio.

## Content source of truth

`/home/dhiraj/dte/Dhiraj_Nande.pdf` is the real resume. All dates, job titles, and skills on the site were
cross-checked against it (not the original creative brief, which had placeholder-ish dates). If the resume
changes, the site's Education/Experience/Skills sections need a matching pass — nothing pulls from the PDF
automatically.

## Deployment

`.github/workflows/deploy.yml` (repo root) auto-deploys on every push to `main` that touches `my_resume/**`:

1. `easingthemes/ssh-deploy@v6` rsyncs `my_resume/` to `/home/ubuntu/deploy_staging/` on the server
2. `appleboy/ssh-action@v1` sudo-moves that into `/var/www/html/`, fixes ownership, `nginx -t`, reloads nginx

Requires two repo secrets (already set): `PRIVATE_KEY` (SSH key authorized on the box), `PUBLIC_IP` (EC2
public IP — **not an Elastic IP**, so it will change if the instance stops/starts; update the secret if so).
Remote user is hardcoded as `ubuntu`.

## Known placeholders / open items

- **GitHub profile URL** — not provided yet. Buttons with `data-placeholder-link="github"` are inert
  (`href="#"`, click logs a console note) until given a real URL.
- **Audio/SFX files** — `assets/audio/*.mp3` referenced in `index.html` don't exist. Sound toggle works,
  everything fails silently without files (see `playSfx()` in script.js). Add real recordings whenever.
- **Content updates** — Dhiraj is gathering more accurate/updated content (as of 2026-07-28) to pass along;
  apply against the resume PDF as source of truth once received.
- Phone number intentionally **excluded** from the public site (user's call — PDF-only, not scraped-web).
- Email used site-wide: `dhirajnande7@email.com` (confirmed by user, taken as-is from the resume PDF).
- LinkedIn: `https://www.linkedin.com/in/dhiraj-nande-o09` — already wired in.

## Notable bugs fixed this project (for context, not a full changelog)

- Mobile: sticky scene-stage was being un-pinned site-wide by a CSS rule meant only for panel scenes,
  causing dead blank-scroll gaps between scenes on phones. Fixed by scoping it to `.scene--panel` only.
- Mobile: touch scrolling felt "page-wise"/jumpy vs. desktop's smooth wheel scroll. Cause: Lenis had
  `syncTouch: false`, so touch bypassed Lenis's eased scroll loop entirely. Fixed with `syncTouch: true`.
- Architecture pipeline packet stagger used `nth-of-type` on `.arch-track`, but siblings `.arch-node` are
  also `<div>`s so the count was off. Fixed with an explicit `--i` custom property per track.
- Amdocs scene: `.signboard--climax` had `position:absolute`, floating it on top of the health-row/pipeline
  strip below instead of stacking in the normal flex flow like every other scene's signboard.
- Education scene: the in-world `.school__board` plaque duplicated the exact same sentence already shown in
  the main glass signboard above it. Shortened to non-redundant flavor text ("Alma Mater · 2014–2018").
- GitHub Actions: `easingthemes/ssh-deploy@v5` doesn't exist as a tag (only `v5.x.x` / `v6`); pinned to `@v6`.

## Design/architecture notes for whoever picks this up

- Character is a single Journey-inspired robed SVG silhouette, cloned from a `<template>` into every
  `.character-slot`, scaling up (`data-scale`) across scenes to show growth over the career timeline.
- No section is GSAP-pinned. Each `.scene` is a tall container (`height: 200–280vh`) with a
  `position: sticky` `.scene-stage` inside it; one scrubbed ScrollTrigger per scene drives parallax
  (`data-speed` on layers) and content reveals (`data-reveal-at` thresholds), all in one generic engine
  in script.js section 5 — **adding a new scene needs no new JS**, just matching markup/data attributes.
- Panel scenes (skills/architecture/achievements/about/resume/finale) intentionally drop the sticky/scrub
  behavior on mobile (`max-width:768px`) in favor of plain flowing content — a deliberate simplification,
  not a bug (see the "Known bugs fixed" note above for the CSS scoping mistake that briefly broke this).
