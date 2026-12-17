# Gymrez — current execution status

Production URL: https://hamrez95.github.io/Gymrez/ . Release source: PR #37, reconciling previous branches and adding durable private training writes. Functional code at 25ae9fcd passed Quality run 81; the Pages workflow records the actual deployed main commit.

## Current change

- Recovered T07 program manager, repository, CSS and RPC migration source are preserved. The unfinished manager stays unexposed until catalog/exercise editing produces playable published plans.
- Private user/household/profile IndexedDB cache and atomic outbox cover workout start, set/rest changes, completion, cancellation and manual body readings.
- Stable IDs/revisions, ordered foreground/reconnect retry, backoff, account checks, cancellation tombstones and explicit server/conflict choice preserve local work.
- Save wording distinguishes device storage from server acknowledgement. Logout blocks outstanding writes and clears the completed account's private cache.
- Downloaded profile/program/workout/measurement data can be read during transient private-API failure. Initial download and reauthentication still need connectivity.

## Validation and limits

TypeScript, lint, 18 unit tests and production build pass locally and in [Quality run 81](https://github.com/Hamrez95/Gymrez/actions/runs/44831414733). All 15 browser checks passed, including two-device mobile/desktop and production PWA full-internet-outage/reload/reconnect. The PWA check found and verified the fix for a public-shell Vary-header cache miss. Authenticated real-database rollback tests passed; no test rows remain. Screenshots and reference overlay were reviewed. The exact-reference visual gate keeps T17 formally open; complete installation/update/pilot coverage remains T18/T24 and all eight mockup comparisons remain T21.

No personal files, credentials or seed datasets are committed. RLS and private Storage remain in place; avatars are the previously provisioned private files. Preview-only browser archives are not silently moved to a private account.

## Remaining work

See [TASK_AUDIT](TASK_AUDIT.md): 2 of 24 tasks formally closed, 22 open with substantial partial implementation. Continue with full catalog/program editing and published-plan adapter (T08/T09/T07), import preview (T10), remaining history/body/settings/PDF/backup, production PWA verification, final art/motion, exact-reference review and the two-person pilot.


## Continuation — T10 archive preview (2026-11-21)

Confirmed previous merge 61dc5a7 is deployed: main Quality run 83 and Pages run 9 succeeded; production returned HTTP 200. The existing private database has both profiles and five program records (read-only count verification).

Archive selection now validates and displays destination profile, storage mode, program/PDF titles, dates, weekly sessions, exercises/sets/reps/rest and measurement count before any writes. Cancel discards preparation. Confirmation imports with stable content IDs; it never activates a plan implicitly. Activation remains a separate existing action. An account change between preview and confirmation is rejected. Cloud batch retries preserve completed items; batch import is not claimed atomic.

TypeScript, ESLint, 21 unit tests and production build passed locally. Local browser execution is blocked at Chromium launch by the host's Unix socket policy; [Quality run 84](https://github.com/Hamrez95/Gymrez/actions/runs/44868552311) passed all 21 unit and 15 browser scenarios. Mobile/desktop previews were inspected; screenshot capture now waits for route opacity and expands exercise details. This is a scoped T10 improvement; manifest fetching, complete immutable version import, editor/catalog and exact visual acceptance remain open. No roadmap issue is marked complete by this change.


## Continuation — anatomical demo correction
The user's reference now explicitly requires anatomical muscular characters with red target muscles. Added an exact-variant media registry and controlled video player using the user's supplied seated machine-curl GIF, preserving the source logo. Other variants retain an explicitly temporary schematic fallback. Only one exercise has anatomical media; the catalog/artwork task remains open. See EXERCISE_MEDIA.md. No private program content was changed. Unit/build checks and mobile/desktop playback checks are required for this release.


## Persistent new-program character instruction
The user confirmed the supplied anatomical figure as the permanent character/style for future training programs, not just a one-off machine-curl example. AGENTS.md and planning/EXERCISE_CHARACTER.md now require consistent identity, grayscale muscular body/black shorts/red active muscles, exact per-variant equipment and motion, and honest missing-media coverage. This documentation change does not claim additional animations or an automatic generation engine.

## Movement atlas · 2026-12-13
Training now includes 473 on-demand illustrations, keyword and equipment search, and exact-label playback. See EXERCISE_MEDIA.md for attribution, scope, limitations and the visual deviation. Production preview checks cover desktop and mobile, reduced motion and offline retrieval. Anatomical video coverage and full visual parity remain open.

## GymMane expansion · 2026-12-13
PR #41 merged after Quality 92. New features on the next branch include a curated 14-muscle selector and equipment suggestions, 18 history-derived badges, bar loading, volume, conversion and Epley estimate, a local per-profile notebook with manual meal totals and dated photo entries. Run npm run dev or npm run build to verify and unpack all 1015 original images from vendor/gymmane (561 food, 410 badge frames, 24 general, 7 seasonal, 13 icon assets). The app uses selected assets only. Preserve the existing Gymrez brand.

Remaining work for the ongoing goal:
1. Verify CI, Pages, real mobile layouts, profile separation and private sync. The device notebook is not a secure vault. Never silently upload its existing photos. Add authenticated private storage, scoped RLS, explicit opt-in migration, offline sync and conflict tests. Extend dated photo browsing and comparison.
2. Connect suggestions to variant-safe substitutions and editing, test history immutability and idempotent imports. Extend Persian metadata and exact demo coverage.
3. Add more equipment profiles, calculators, earned badge types and interactive badge art. Food thumbnails are not nutrition data. Extend validated nutrition entry, history and goals.
4. Implement a tested smartwatch companion for workout controls, rest and reconnect. Do not equate a narrow web viewport with device validation.
5. Finish PACE visual checks, accessibility, end-to-end testing and deployed verification before closing the goal.

## Photo comparison
Open the device notebook on a date with a picture and select an earlier date. Photos use separate user, household and profile keys. Multiple photos on either day can be selected. No automatic uploads. Protected cloud migration and Wear OS verification remain open.

## Routine-first home and workout refresh
The user explicitly requested GymMane-style navigation, quicker data loading and direct access to the three-day routine. This overrides PACE sheet parity where the two designs conflict. The home now shows a weekly summary, a suggested session, a three-card routine deck and shortcuts. Programs includes the five-week template without a personal PDF or measurements. The workout route supports /workout?plan=three&day=0&preview=1 through day=2. Starting still requires a successful workout read and writes an immutable snapshot. The current imported plan takes priority on home. Unfinished sessions can be resumed separately. Local commit UI reads the saved device snapshot while the outbox syncs. Route chunks load independently. Public SVG posters derive from the original CC BY-SA artwork. Cloud and guest histories are still separate.

## 2026-12-13 — device notebook and profile recovery
- PR #45 merged after Quality 49136316590. Pages run 49136642051 succeeded. Home, programs/ and workout/?plan=three&day=2&preview=1 returned HTTP 200 with identical shell hashes after deployment.
- Offline Chromium reproduced a paused IndexedDB photo save. Only the device notebook mutation now runs independently of connectivity. Browser checks cover disconnected writes, profile isolation, comparison, deletion, nutrition totals and reload. Screenshots use synthetic entries and Playwright output paths.
- Retry profile discovery in place without bypassing membership checks. Test coverage uses delayed HTTP 403 responses and a synthetic restored session. This is not a live account sign-in or production RLS verification. Keep private notebook data on-device. Cloud migration and physical watch checks remain open.

## 2026-12-13 — mobile links and exercise contours
- #46 released via Pages 49137313319. Three workout links, programs, progress and profile returned 200. Additional synthetic Chromium production checks passed at 175 ms latency and 350 kB/s download on phone and desktop: sign out, guest isolation, synthetic session re-entry, direct third day. The unbundled dev run exceeded its navigation timeout. No live credentials used.
- Restore even-odd rendering from GymMane's exercise_art.dart for all 473 posters and pose sequences. Keep CC BY-SA credits and existing exact-match media priority. Assisted pull-up has three distinct frames. The browser test checks filled area, stage selection and poster markup.
- Use a static dashboard URL without account identifiers, retain both legacy guest paths, and link routine cards directly to the Pages directory with a trailing slash. No private dashboard files generated.

## Gymrez palette
Use turquoise #40E0C0 on the original navy surfaces, dark teal on light surfaces and pale mint for detailed exercise contours. Keep routine-first layout and existing exercise credits.

## 2026-12-13 — device photo validation
- Main de1c372 passed Quality and Pages 49137964602. Root responded HTTP 200. Preserve the routine-first mobile layout from #44 over the old PACE reference.
- Decode photo files before IndexedDB insertion. Reject corrupt content offline while retaining the caption for retry. The device-check regression uses a synthetic invalid PNG and valid replacement. No cloud photo upload or change to RLS.

## 2026-12-13 — Persian notebook history
- Browse days with food or photos newest first using the local profile's distinct IndexedDB keys. Keep manual dates and allow choosing an earlier recorded day during comparison. A food-only day can have no photo.
- Synthetic device-check covers Persian display, offline navigation and comparison, profile separation and removal of the last entry for a date. No cloud migration or live private data.

## 2026-12-13 — session equipment alternatives
- In the built-in preview, choose or undo an alternative in the movement inspector before starting. Drafts are temporary. Starting snapshots the selected day with its new labels and media. Imported documents and past sessions remain unchanged.
- 25 of 26 slots have a mapped option. Leg extension remains unchanged. These are different movements, not load equivalents. Tests cover round order, exact art IDs, undo and resume. No watch or private production verification.

## 2026-12-13 — public pose recovery
- #51 published at f7c4232. Pages workout route and incline-chest-press-machine SVG returned HTTP 200. TrainingPage-Dm1rfqA5.js contained the substitution controls.
- Share the pose player's frame checks with the worker before writing public pose responses. Retire the v2 cache. Exercise a malformed HTTP 200, network retry and offline replay in a production browser test. No private routes added to caching.

## 2026-12-14 — public notebook and award art
- On first use, retain public food and medal WebP files only when their SHA-256 matches the GymMane pack manifest. No bulk download, user images, account paths or query strings. The PWA regression covers wrong bytes with a valid MIME type, retry, query exclusion and disconnected reads.

## 2026-12-14 — interactive workout history
- Open recorded days on the Persian progress calendar or jump across months using the profile's day list. Read immutable session snapshots, including timed sets, load and zero RIR. Reset selection on profile changes.
- Synthetic tests cover Tehran midnight, multiple sessions on a day, navigation, set details and profile isolation. No changes to cloud permissions or history storage.

## 2026-12-14 — session adjustments
- Built-in preview supports round and rest changes before starting. Paired sets stay aligned. Rest is per movement. Reset affects only the selected day's settings and preserves swaps. Draft changes are temporary until start. The stored session snapshot is independent of the original template.
- Tests exercise reset, resume, zero rest and paired substitutions. No private data, storage schema or authorization changes.

## 2026-12-14 — reusable day defaults
- Explicitly save or remove built-in swaps, rounds and rest for one day in IndexedDB. Scope by account, household, profile, template version and day. Reset keeps a revision marker so stale writes cannot silently restore removed settings.
- These defaults are browser-local. The current session snapshot and imported documents stay independent. Synthetic browser coverage includes offline writes, two tabs, reload, profile isolation and reset. Cloud migration and physical watch checks remain open.

## 2026-12-14 — optional offline routine images
- Programs offers explicit preparation for the three built-in days, alternatives and atlas credits. Three concurrent requests at most, stop and retry, check the installed worker cache before counting each file. Recheck after shell upgrades or browser eviction. No personal files or API calls in the pack.
- Production PWA test simulates a delayed HTTP 503 then retry, disconnects, and opens an assisted pull-up poster and player.

## 2026-12-14 — profile and sync
- Profile shows completed session totals and a separate active session resume action, links to history, awards, notebook and programs, and explains local storage. Manual queue retry checks household and user, then refreshes workout and measurement queries.
- Synthetic phone and desktop coverage includes profile switching, active session separation, resume and diary navigation. Physical watch and live private session checks remain open.

## 2026-12-14 — watch browser controls
- Open an active workout on a compatible browser and choose نمای ساعت. Reuse the same workout snapshot, form, rest controls, conflict queue and profile scope. Exit for finish/cancel. The URL flag contains no credential. Guest sessions remain local. Two devices require separate authorized sessions with access to the same profile.
- Production PWA test uses a synthetic API and two isolated Chromium clients, one at 240×240 with touch. Exercise offline set, pause, reload, reconnect, phone recovery, resume and skip. This is browser support only. Physical hardware and native watchOS / Wear OS integration are unverified.

## 2026-12-14 — meal corrections
- Edit a saved meal in place, including its label, optional image selection, calories and macros. Recalculate totals after IndexedDB commit. Guard edits and deletes with profile, day and revision checks. Existing unversioned records remain supported.
- Synthetic browser test covers cancel, offline decimal correction, stale second tab, recovery and reload. Data stays in the device notebook.

## 2026-12-14 — equipment and muscle discovery
- 92 named suggestions across 14 muscle groups. Keep the chosen equipment when supported by the next muscle and clear it otherwise. Persian names are searchable alongside existing keywords. Catalog size and source attribution unchanged.
- Synthetic tests cover selecting a variant and checking its player ID, retaining and clearing equipment, Persian search, unique suggestions and matching atlas IDs. This is a discovery list, not automatic program substitution.

## 2026-12-14 — earned medals
- Derive first unlock timestamps from completed sessions with recorded sets. Use exact elapsed milliseconds for hour thresholds, logged loads for volume, exercise identities and distinct Tehran training days for longest streaks. Added five streaks, one variety award and earned/pending filters.
- Synthetic checks cover cutoff rounding, same-day sessions, empty and unfinished workouts, sorting and filtering. Dates reflect available history only.

## 2026-12-14 — available plate pairs
- Parse Persian, Arabic and Latin decimals. Solve symmetric bar loading with available pairs, minimizing plate count. Offer explicit lighter/heavier choices for unreachable totals. Unspecified quantities remain unlimited.
- Tests cover non-greedy constraints, invalid counts, decimal bars, Persian entry, choosing a neighbor and reset. The calculator does not persist inputs.

## 2026-12-14 — device photo encryption
- Default new photos to password protection, with explicit plain storage available. Encrypt caption, MIME and bytes using AES-GCM, per-file random salt and IV, PBKDF2-SHA256 (600000 rounds). Bind the record ID, day and scope. No recovery secret or cloud copy. The date remains visible and device data can still be deleted. No automatic migration of older photos.
- Synthetic tests inspect IndexedDB, reject a wrong password, unlock after reload offline and relock. Browser protection does not replace account access controls or secure a compromised browser.

## 2026-12-14 — opt-in protection of older photos
- The owner can replace one plain device photo and caption with an encrypted record. Decrypt and verify the bytes, caption and type before the revision-checked transaction. The old row stays untouched on verification failure. Notify open notebook tabs to refresh without sending any record contents.
- Synthetic browser coverage checks mismatched passwords, offline protection, another tab, reload and unlock. Dates remain visible. This does not erase backups or other copies, upload photos or enable password recovery.

## 2026-12-14 — installed navigation on slow connections
- Known app routes use the installed public entry HTML first. Preserve the requested URL for routing and membership checks. Never store query-specific HTML. If evicted, try to restore only the clean base document. Unknown URLs pass through.
- Built Chromium regression stalls the third-day document request, checks service worker response, evicts the shell, tests clean repair and reloads offline. Initial installation still needs a working network. Existing synthetic private sync and re-entry tests remain required.

### Meal portions
Notebook accepts Persian, Arabic and Latin decimals for direct totals or nutrition per 100 g. Original label values and consumed weight stay in the local entry for offline edits. Browser coverage includes invalid weight, reload and recalculation.

### Measurement retries
A duplicate write now requires matching metrics under the same household, profile and row ID. Keep divergent entries for explicit conflict resolution. Preserve read failure classification during verification. Synthetic browser tests cover matching and divergent responses across reload.

### Resume across competing sessions
Keep the queued active workout visible across remote refresh, offline restart and explicit resolution of another session. Apply remaining writes over the fetched server history in creation order. Synthetic IndexedDB tests cover conflicting starts and independent recovery.

### Progress readings
Manual measurement fields accept Persian, Arabic and Latin decimals and focus invalid entries. The chart compares with the preceding dated reading from the same source. Fat changes use percentage points. Browser coverage includes validation, reload and chart navigation with synthetic readings.

### Reordering the built-in routine
Move exercises or entire supersets before starting. Order persists with optional per-profile device defaults. Substitutions and dose remain attached to original exercise IDs. Browser tests cover reload and resume. Imported documents and past snapshots stay unchanged.

### Personalized day cards
Home and Programs read saved starter options by account, household, profile and day. Edited days show actual rounds and the first exercise instead of a fixed duration. Direct links and active snapshots remain independent. Browser regression covers both decks and reopening the edited day.

### Matching set history
The player looks up the same round, movement label and unit from prior completed snapshots within the profile, even after reordering. Falls back to the current session when no historical round matches. Browser tests distinguish initial and later reps from a manual edit.

### Localized workout logging
Accept Persian, Arabic and Latin digits in set counters and normalize the decimal separator for loads. Reject invalid ranges and fractional reps before the append-only write. Browser coverage includes keyboard adjustment, zero RIR, reload and history.

### Movement history search
Filter completed sets and the recent-session chart using Persian or English names from the original workout snapshots. Normalize Arabic letter variants and spacing. Queries stay in component state and reset per profile. Browser test covers two performed movements, a planned but unlogged exercise and clearing the filter after reload.

### Encrypted photo privacy
Manual lock clears decrypted views and pending unlock forms in this page and other same-origin tabs supporting BroadcastChannel. Only a lock signal is sent. Closing comparison clears local views. Each decrypted view expires after two minutes. Plain photos are unaffected. Offline browser regression uses two tabs and an advanced clock.

### Equipment inventory
Muscle recommendations optionally combine multiple reviewed gear groups. Selections persist locally per account, household and profile. Empty matches remain explicit until the user widens the filter. Browser scenario covers reload, muscle changes and profile separation.

### Equipment-aware routine substitutions
Starter previews use the current profile inventory for reviewed primary-equipment pairs only. Explicit selection updates the draft, including a return to the original movement when equipment changes. No automatic changes to active or imported sessions. Browser checks cover selection, reverse suggestion and resume.

### Offline seven-day nutrition
The diary aggregates local meals in the inclusive seven days ending on the selected date. Average counts distinct days with meals. Photo-only and absent days are excluded. Explicit offline query mode for diary data. Built PWA regression covers offline reload, repeated entries and the year boundary.

### Wrist completion
After all rounds, the compact player allows explicit confirmation or cancellation and displays a device-local summary. Uses the existing workout queue and revision checks. Synthetic 240px browser regression covers offline final set, reload, cancellation, completion, reconnect and history on another client. Physical hardware remains unverified.

### Private link entry
Hold the app shell while an explicit connection link is pending. On failure expose only a generic error and explicit return to the existing session or local preview. Strip even empty fragments before attempting connection. Synthetic browser coverage delays a rejected request with an existing session and verifies no profile reads until explicit return.

### Archive file integrity
Program files require a PDF header and matching archive SHA-256 before download. Missing files have a status instead of a download action. Retry failed archive reads and downloads in place. Synthetic browser test delays a mismatched HTTP 200 response, then retries with matching bytes.

### Medal progress and earning session
Time and load progress retain fractional hours and tonnes. Remaining minutes round upward and load uses kg. The first qualifying completed session supplies the title and Tehran date. Streaks show the best run. Regression checks cover threshold boundaries and a reloaded session.

### Late private reads
Use IndexedDB read ordering per scope and resource to reject stale responses after a newer read, local edit, explicit conflict resolution or cache clearance. Regression tests exercise a fully acknowledged set during a slow read, reversed responses and clearing private storage during initial fetch.

## 2026-12-17 · Offline profile access

Refresh choices on reconnect. A confirmed membership removal narrows the offline list and an authorization denial clears it. Pending writes are untouched. Synthetic browser coverage checks removal and HTTP 403 after a successful read, offline restart, and restoration on reconnect. A disconnected device cannot observe a new revocation until it contacts the server.

## 2026-12-17 · Explicit profile selection

When a selected private profile disappears on reconnect, stop the protected view and offer the chooser. A synthetic browser test covers replacement, reload and explicit return to the chooser. Guest routine shortcuts are unchanged.

## 2026-12-17 · Membership refresh

An empty private chooser can recheck membership after an invitation without signing out. During a slow refresh the loading status replaces the action. Synthetic browser coverage checks two membership reads and entry into the routine list.

## 2026-12-17 · Offline installation recovery

First registration and installation failures surface a Persian retry action without leaving the active page. A production browser test requests a missing worker script, retries registration and reloads the chooser offline. This covers one failure mode of the readiness wait, not every possible timeout.

## 2026-12-17 · Notebook day navigation

Persian date heading and day shortcuts use Tehran today and calendar-day arithmetic. Navigation stays locked while editing or saving. Production offline browser coverage includes the December–January transition, restoring saved meals and returning to today.

## 2026-12-17 · Progress chart ranges

30 and 90 calendar days end at the last available reading for the selected metric, including that day. All history remains available. Synthetic browser checks cover both cutoffs across a year boundary.

## 2026-12-17 · Selective routine reset

Restore set counts or rest independently without dropping exercise order, substitutions or other edits. Shared set counts reset across the superset. Test the saved result after reload.

## 2026-12-17 · Routine rep targets

The built-in routine supports a fixed target for all sets of an individual repetition exercise. The original prescription can be restored independently. Timed movements are unchanged. Browser coverage checks persistence and reset alongside rest and set adjustments.

## 2026-12-17 · Quick repetition entry

During execution tap the prescribed count or either endpoint of a simple rep range to populate the editable field. No automatic logging. Complex prescriptions and timed tasks remain manual. Browser tests exercise the saved target and manual correction.

## 2026-12-17 · Timed set stopwatch

Timed exercises have an in-page stopwatch with pause, resume and explicit transfer of whole seconds. Reset leaves the editable field intact. Untransferred time is local to the mounted form. Browser coverage moves a timed exercise to the first position and verifies manual transfer.

## 2026-12-17 · Stopwatch recovery

Keep running and paused stopwatch state in session storage scoped to profile, workout and set. Reset removes the snapshot. Reload coverage checks running, paused and cleared states. The editable input is still unsaved until the set is logged. Storage-disabled browsers retain in-memory timing only.
