# Backlog

Candidates, not commitments. [How scoring, sorting, and shipping work](#backlog-rules)

Tracks future features, improvements, and known bugs for squalr.us. Items here are not committed work — they're candidates. The shipped trail lives in [CHANGELOG.md](./CHANGELOG.md), versioned by [semver](https://semver.org/).

This file is rendered on the site at [/backlog](https://squalr.us/backlog/) and read directly by Claude when picking up work — it's the single source of truth for "what's next," not a copy of one.

## 🎯 Next up

| Score | Ref | Item | Domain | Effort | Value | Now |
| --- | --- | --- | --- | --- | --- | --- |
| 13 | R1 | [AIM-style buddy list widget backed by Steam friends API](#aim-style-buddy-list-widget-backed-by-steam-friends-api) | Homepage widgets | M | H | — |
| 13 | R2 | [Restore WinAmp now-playing widget backed by Last.fm](#restore-winamp-now-playing-widget-backed-by-lastfm) | Homepage widgets | M | H | — |
| 11 | R3 | [Scheduled rebuild so future-dated posts auto-publish](#scheduled-rebuild-so-future-dated-posts-auto-publish) | Publishing | S | M | — |
| 9 | R4 | [Replace fake guestbook with GitHub Discussions (Giscus)](#replace-fake-guestbook-with-github-discussions-giscus) | Community | M | M | — |
| 9 | R5 | [Restore Discogs collection panel as Columbia Records](#restore-discogs-collection-panel-as-columbia-records) | Homepage widgets | M | M | — |

---

## 🧭 By domain

### Homepage widgets

| Score | Ref | Item | Type | Effort | Value | Depends | Now |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 13 | R1 | [AIM-style buddy list widget backed by Steam friends API](#aim-style-buddy-list-widget-backed-by-steam-friends-api) | feature | M | H | — | — |
| 13 | R2 | [Restore WinAmp now-playing widget backed by Last.fm](#restore-winamp-now-playing-widget-backed-by-lastfm) | feature | M | H | — | — |
| 9 | R5 | [Restore Discogs collection panel as Columbia Records](#restore-discogs-collection-panel-as-columbia-records) | feature | M | M | — | — |

### Publishing

| Score | Ref | Item | Type | Effort | Value | Depends | Now |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | R3 | [Scheduled rebuild so future-dated posts auto-publish](#scheduled-rebuild-so-future-dated-posts-auto-publish) | feature | S | M | — | — |

### Community

| Score | Ref | Item | Type | Effort | Value | Depends | Now |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 9 | R4 | [Replace fake guestbook with GitHub Discussions (Giscus)](#replace-fake-guestbook-with-github-discussions-giscus) | feature | M | M | — | — |

---

## 📝 Open

### Scheduled rebuild so future-dated posts auto-publish

**Ref:** R3
**Type:** feature
**Depends:** —

**Why:** Future-dated posts don't go live on their own. Hugo hides future content by default (`buildFuture` is unset → `false`), and the site only rebuilds on `push` / `pull_request` — there's no cron — so even after a post's date passes, nothing republishes until the next manual push. Setting a publish date and walking away doesn't work today; you have to push something on/after the date. A scheduled rebuild closes that gap.

**Notes:**

- Add a `schedule` trigger to `.github/workflows/azure-static-web-apps-blue-plant-0a72bd81e.yml` alongside the existing `push` / `pull_request`:

  ```yaml
  on:
    push:
      branches: [main]
    pull_request:
      types: [opened, synchronize, reopened, closed]
      branches: [main]
    schedule:
      - cron: '0 13 * * *'   # daily 13:00 UTC; posts publish within ~24h of their date
  ```

- The build/deploy job's `if:` currently gates on `push` / `pull_request` only — widen it so the `schedule` event also runs the build+deploy job (e.g. add `|| github.event_name == 'schedule'`). The close-PR job stays `pull_request`-only.
- Keep `buildFuture` **false** — that's the point (future posts stay hidden until their date passes, then a scheduled build picks them up). Don't set `buildFuture: true`, which would publish them immediately.
- Tradeoff: a daily cron means up to ~24h latency between the post's date and it going live; tighten the cron if you want finer granularity. Note GitHub's scheduled workflows can be delayed under load and are disabled after 60 days of repo inactivity.
- Document the "set a future `date`, it publishes on the next scheduled build" behavior in CLAUDE.md's posting section when this ships.

---

### AIM-style buddy list widget backed by Steam friends API

**Ref:** R1
**Type:** feature
**Depends:** —

**Why:** The 90s GeoCities theme is strongest when it feels lived-in. A real AIM-style buddy list showing actual Steam friends online/offline/in-game would make the homepage feel like a genuine throwback desktop rather than a CSS exercise. Steam's public Web API makes this possible without any auth flow from visitors.

**Notes:**

- **Widget concept:** A draggable (or fixed) "Buddy List" window — title bar reads "Buddy List", rows grouped by "Online" / "Away" / "Offline", each entry shows a friend's Steam display name and a coloured AIM-style status dot.
- **Steam Web API is the right backend:**
  - `GET https://api.steampowered.com/ISteamUser/GetFriendList/v1/?key=KEY&steamid=STEAMID&relationship=friend` returns friend SteamIDs.
  - A second call to `GetPlayerSummaries` fetches display names, avatars, and `personastate` (0 = offline, 1 = online, 2 = busy, 3 = away, 4 = snooze, 5 = looking to trade, 6 = looking to play).
  - Your Steam profile must be set to **Public** for the friend list to be readable.
  - API key is free at `https://steamcommunity.com/dev/apikey` — store it in Azure Static Web Apps application settings and proxy the call through a small Azure Function or API route so the key is never in the client bundle.
  - Rate limit: 100,000 calls/day — well within range for a personal site.
- **Why not Xbox or Discord:** Xbox's friends API requires per-visitor OAuth. Discord's API also requires OAuth. Last.fm has a friends endpoint but the social graph there is low-activity. Steam is the clear choice.
- **AIM visual fidelity:** Classic AIM color scheme (white bg, yellow/blue accents, running-man favicon). The window can share drag logic with the Win95 windows item.
- The static AIM username display (shipped in v1.3.4) is the MVP; this widget is the deluxe version.

---

### Replace fake guestbook with GitHub Discussions (Giscus)

**Ref:** R4
**Type:** feature
**Depends:** —

**Why:** The current guestbook is `localStorage`-backed — each visitor sees only their own entries, nobody else's. It reads as a placeholder. Replacing it with a real commenting system backed by a public platform gives visitors an actual social touchpoint and makes the page feel alive.

**Notes:**

- **Recommended: Giscus** (`giscus.app`) — open source, zero ads, no tracking beyond GitHub, uses GitHub Discussions as the storage backend. Visitors need a GitHub account to post; that's a reasonable bar for a developer-audience site.
  - Enable GitHub Discussions on this repo, create a "Guestbook" category.
  - Generate the embed snippet at `giscus.app` (choose repo, category, theme). It produces a `<script>` tag to drop into the guestbook partial or directly in `index.html`.
  - Theme it to match the 90s aesthetic: Giscus accepts a `data-theme` URL pointing at a custom CSS file — wire up a Win95-style sheet to make comments feel native to the site.
- **Alternative: GitHub Issues as guestbook.** One pinned Issue = the guestbook thread. `GET /repos/{owner}/{repo}/issues/{n}/comments` returns replies; render them client-side for full control, more code.
- **Not recommended:** LinkedIn has no public embeddable API. Twitter/X API is now paywalled. Disqus is free but ad-supported and adds tracking. Utterances is similar to Giscus but uses Issues (less semantic for a guestbook).
- When Giscus is wired up, strip the fake guestbook logic from `cybershack.js` to avoid confusion and reduce the bundle.

---

### Restore WinAmp now-playing widget backed by Last.fm

**Ref:** R2
**Type:** feature
**Depends:** —

**Why** — The WinAmp "Now Spinning" player was one of the most visible pieces of the 90s homepage, with a "NOW PLAYING" marquee slot on every page. It went dead when Last.fm started requiring a paid Pro subscription on the API key owner (v1.16.0 removed it). Restoring a live now-playing display brings back the personality without the console errors.

**Notes:**

- The removed code is in git history: the player markup, fetch/render JS, window controls and Start-menu restore hook in `cybershack.js`, `_winamp.scss`, and the Last.fm preconnect hints. See the v1.16.0 changelog entry for the file list.
- Blocker to resolve first: every Last.fm API call returns 403 unless the key owner's account has a paid Pro subscription. Options are (a) subscribe, or (b) use a different music source. Moving the call to a proxy or to build time hides the key but doesn't get around the 403.
- If live data is kept, the key must not ship in client JS. Proxy the call through a small Azure Static Web Apps API route (`api/`) with the key in application settings, as the Steam widget notes describe.
- Restore the Last.fm and album-art CSP allowances in `static/staticwebapp.config.json` (removed in v1.16.0) only for the sources actually used.
- Respect the reduced-motion and mobile rules in `_responsive.scss`; the marquee slot should come back on every page.

---

### Restore Discogs collection panel as Columbia Records

**Ref:** R5
**Type:** feature
**Depends:** —

**Why** — The "Columbia House" sidebar panel showed a record collection and gave the homepage a second retro layer next to the fake Columbia House ad. It was removed in v1.16.0 when Discogs started returning 401 for unauthenticated requests. Restoring it with a proper integration makes that panel real again.

**Notes:**

- Investigate the Discogs API before building. Its docs at `https://www.discogs.com/developers` cover authentication (personal access token, OAuth 1.0a for user-scoped data) and rate limits (60 requests/min authenticated, 25/min unauthenticated).
- The token cannot ship in client-side JS. Two viable approaches:
  - **Build-time fetch:** Hugo's `resources.GetRemote` with the token from an env var in the GitHub Actions workflow. The collection is baked into the static HTML at each build, so it refreshes on each deploy (or on the scheduled rebuild, if that item ships first).
  - **Runtime proxy:** a small Azure Static Web Apps API route that holds the token and returns a trimmed JSON payload. Gives live data but adds a function to maintain.
- Build-time is the simpler default for a personal site. Decide which before writing code.
- Keep the Columbia Records naming and the fake Columbia House ad as a pair; the panel itself should credit Discogs as the data source (their API terms require attribution).
- Restore the `api.discogs.com` (connect-src, if runtime) and Discogs image host (img-src) CSP entries removed in v1.16.0, only for whichever approach is chosen.
- The old implementation is in git history (v1.8.2 added the sidebar with Discogs polling; v1.16.0 removed it).

---

## Content queue

Drafted / scheduled posts, with their intended go-live dates. Future-dated posts stay hidden until their date passes **and** a build runs after it (see [Scheduled rebuild so future-dated posts auto-publish](#scheduled-rebuild-so-future-dated-posts-auto-publish) — until that ships, publishing one means pushing a commit on/after its date). Titles are intentionally visible here — call it a teaser.

| Post | Go-live | Status |
| --- | --- | --- |
| Still Here. New Chapter. | not set | draft — **needs Chad's review** (personal details / Dura specifics are placeholders) |

---

## Shipped

Shipped items live in [CHANGELOG.md](./CHANGELOG.md), versioned by semver. See [Shipping a backlog item](#shipping-a-backlog-item) below for the migration steps.

---

## Backlog rules

### Scoring and order

Items are grouped by primary domain, with one table per domain covering every item type.

- **Score**: (value points × 2) + effort points + 1 for each open item that lists this one under Depends + 20 if Now is set. Higher goes first.
- **Ref**: a permanent ID such as `R12`, assigned in the order items were added. Never renumber or reuse one.
- **Type**: feature | improvement | bug | cleanup | known issue | limitation
- **Effort**: S = single turn (5), M = full session (3), L = a few sessions (1), XL = too big to start; split it first (0)
- **Value**: H = high user impact (5), M = moderate (3), L = polish / upkeep (1)
- **Depends**: Ref(s) of other open backlog items that must ship first, or `—`. An item with anything here is blocked.
- **Now**: a short reason the item can't wait, such as `security`, `broken`, or `due 2027-01-15`; otherwise `—`. If a Now item is blocked, the items blocking it become Now too (`blocks R12`).
- **Sort rule**: score (high→low), then effort (S→XL), then value (H→L), then number of dependencies (fewest first). Applied within each domain table.
- **Next up**: the first five unblocked items across all domains, by the same sort rule.
- **Large items**: L items can be started as they are. Split an XL item into S, M, and L items before starting it, so each piece gets its own score.

After editing by hand, run `/refresh-backlog` to update scores, order, and Next up.

### Shipping a backlog item

When a backlog item lands, run the same checklist every time so the version trail and the changelog stay accurate:

1. **Decide the version, then branch off `main` named for it.** Pick the new version using the semver rules in step 4, then cut a working branch named `vX.Y.Z` off the current `main` — e.g. `git switch -c v1.1.0 main`. All the edits below land on that branch; never commit shipping work straight to `main`.
2. **Move the entry to [CHANGELOG.md](./CHANGELOG.md).** Add a new version block at the top — date it (`YYYY-MM-DD`), classify the change (`Added` / `Changed` / `Fixed` / `Removed`), and write the user-facing summary there. Don't leave a duplicate in this file. **Adding this block _is_ the version bump** — the footer chip and `/changelog` page read the latest version straight from the top of `CHANGELOG.md` at build time, so there is no separate version constant to edit.
3. **Update the docs as needed.** Touch only the files where reality actually changed — don't churn them otherwise. Typical triggers:
   - **CLAUDE.md** — a new layout/template pattern, a new convention (image folders, frontmatter fields), a new gotcha, or invalidation of an existing one.
   - **docs/TECH-STACK-AUDIT.md** — a dependency/version/CI change, or an audit item resolved (tick it off rather than leave it stale).
   - **A blog post** — only if the change is itself worth writing about (this is a blog; shipping notes ≠ posts).
4. **Pick the new version by [semver](https://semver.org/):**
   - `feature` → minor bump (e.g. `1.0.1` → `1.1.0`)
   - `bug` / `improvement` / `cleanup` / `known issue` (if it actually shipped) → patch bump (e.g. `1.0.0` → `1.0.1`)
   - breaking change (URL structure, feed format, removing a page) → major bump
   - Reset the lower segments on a higher bump (a minor bump zeroes the patch).
5. **Remove the row from its domain table** under By domain, and delete its detail block from Open. Clear its Ref from any other item's Depends, then run `/refresh-backlog` to update scores, order, and Next up. Never renumber or reuse Refs.
6. **Build as the correctness gate.** Run `hugo --minify` with Dart Sass on `PATH` (see [CLAUDE.md](./CLAUDE.md)). It must exit clean — a broken SCSS pipeline or template error fails here, not in CI.
7. **Commit, push the branch, open a PR.** The PR gets an Azure preview deployment (staging URL posted as a comment) — eyeball it. The agent's job ends at "PR opened with a clean build"; you review the preview and merge the PR yourself. Merging to `main` triggers the production deploy. (Merging is the human review gate — keep it manual.)

Format per item:

- **Title** — one-line summary
- **Ref**: permanent ID, never reused
- **Type**: feature / improvement / bug / cleanup / known issue / limitation
- **Depends**: Refs of open items that must ship first, or `—`
- **Why** — what problem this solves or value it adds
- **Notes** — implementation hints, dependencies, open questions
