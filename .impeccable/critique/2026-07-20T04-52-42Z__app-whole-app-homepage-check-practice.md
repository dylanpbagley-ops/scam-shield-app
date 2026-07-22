---
target: whole app (homepage, check, practice)
total_score: 32
p0_count: 0
p1_count: 2
p2_count: 3
timestamp: 2026-07-20T04-52-42Z
slug: app-whole-app-homepage-check-practice
---
## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Good micro-feedback (button says "Checking…", real-progress OCR sweep, outcome-logging confirmation) — but the verdict/debrief panel renders below the fold with no auto-scroll, so the moment of highest stakes looks like nothing happened. |
| 2 | Match Between System and Real World | 4 | Plain-language verdict labels, real named agencies (FTC/FBI/AARP) instead of vague jargon. |
| 3 | User Control and Freedom | 3 | Good exits everywhere (Cancel, "Exit Practice," double-confirm delete) — but no way to browse/revisit individual past checks, only aggregate counts. |
| 4 | Consistency and Standards | 3 | Strong shared component system — but signup has one password field while password-reset requires confirmation, for the same underlying action. |
| 5 | Error Prevention | 3 | Buttons correctly disable on invalid input; delete-account has a real confirm step. The signup password-typo gap is the main hole. |
| 6 | Recognition Rather Than Recall | 4 | All nav is text-labeled; manipulation-tactic percentages shown alongside the dial rather than requiring interpretation. |
| 7 | Flexibility and Efficiency of Use | 2 | No keyboard shortcuts anywhere; single linear path for every task (defensible for this audience, but a real gap against the heuristic). |
| 8 | Aesthetic and Minimalist Design | 4 | Standout heuristic — restrained palette, one color doing the brand work, calm verdict panels. |
| 9 | Help Recognize/Diagnose/Recover from Errors | 4 | Every tested error path was plain-language and specific, forms preserve state on error. |
| 10 | Help and Documentation | 2 | No tooltips or glossary; manipulation-tactic labels ("Isolation," "False Authority") are shown with no inline definition. |
| **Total** | | **32/40** | **Good — solid foundation, address the reveal-visibility and confirmed ViewTransition bug below first.** |

## Anti-Patterns Verdict

**Does this look AI-generated? No.** Both assessments agree: a custom OKLCH palette (not stock Tailwind blue), a genuinely desaturated verdict-color system, Fraunces rationed deliberately to page h1s/verdict headlines/card hooks (never buttons or body), custom SVG chrome throughout (hero backdrop, feature icons, the RiskDial gauge), and copy that's honest about real platform limits (SecondOpinionPanel's SMS hand-off explanation) rather than glossing over them. One minor "generic skeleton, custom clothes" spot: the homepage's three-feature-card section is a common icon+title+description pattern, executed with enough personality it doesn't read as templated.

**Deterministic scan**: `detect.mjs --json` on all app source returned a clean `[]` (exit 0). This is very likely a **false negative**, not confirmation of cleanliness — the tool's non-HTML/non-URL mode is regex-only with no DOM/computed-style access, so a Tailwind/React codebase styled entirely via `className` is largely invisible to it. The tool's own accurate URL/Puppeteer mode failed (`puppeteer` not installed in this environment). The manual browser evidence below is the real signal here, and it caught things the CLI scan structurally cannot.

**Browser evidence (confirmed live, in an isolated single-tab session — not the shared-profile cross-talk noted below)**:
- **A real, 100%-reproducible React console error** on `/check`'s primary action: "There are two `<ViewTransition name=\"check-reveal\">` components with the same name mounted at the same time" (`app/check/page.tsx:444`). I re-verified this myself, live, in a clean tab, and it fires on the very first check — not just on re-checks or under concurrent load. The verdict still renders (the fallback path works), but the "Check Message" button-morphs-into-verdict animation this was built to deliver silently fails every time — the feature is currently non-functional in practice, not just imperfect.
- A measured (not eyeballed) contrast finding: the **disabled** "Check Message" button in light mode computes to ≈2.31:1 (white text on a 50%-opacity teal fill) — below AA thresholds, though WCAG 1.4.3 exempts disabled controls, so this is a "worth tightening" note rather than a violation. The **enabled** state measured 6.55:1, comfortably passing.
- Nav bar wraps to two rows at ~958px width when logged in ("My Account" is longer than "Log In").
- Theme (light/dark) did not reliably persist across one observed navigation — flagged with lower confidence since it was observed during the shared-browser-profile cross-talk (see below), not independently reproduced.

## Overall Impression

The visual design and copywriting are genuinely strong — this doesn't read as AI-generated, and the "reassure, don't alarm" philosophy is real and felt, not just stated (the muted verdict colors, the front-loaded "you can hang up right now" reassurance in live-call mode). The biggest gap is that the newest, most ambitious feature work (the View Transition morph) has a confirmed, reproducible bug that means it doesn't actually do what it was built to do — and separately, the single highest-stakes moment in the product (the verdict arriving) has a visibility gap that works against the product's own stated purpose.

## What's Working

1. **The desaturated verdict-color system is a genuine differentiator.** Confirmed live in both themes: light-mode "High Concern" uses a pale pink background with dark maroon text, not alarm-red — serious without reading as an emergency, which is exactly the anti-manipulation stance the product claims (most "trust & safety" tools reach for the opposite).
2. **Component discipline produces real cohesion.** `Button`, `Card`, `TextField`, `VerdictBadge` are used everywhere with no one-off styling escapes found across `/check`, `/practice`, `/account`, and the auth pages — load-bearing for trust in a fraud-prevention tool.
3. **Copy is honest about real platform limitations instead of glossing over them.** `SecondOpinionPanel.tsx`'s SMS hand-off explanation ("no website can press Send on the user's behalf...") directly prevents false confidence that something was sent when it wasn't.

## Priority Issues

**[P1] The button-morphs-into-verdict View Transition throws a real, reproducible error and doesn't actually animate**
- **What**: `app/check/page.tsx` — the "Check Message"/"Check This Call Now" button (lines 370, 427: `name={result ? 'check-cta-done' : 'check-reveal'}`) and the verdict panel (line 444: `name="check-reveal"`) both claim the name `"check-reveal"` at a moment React's ViewTransition doesn't tolerate. Confirmed live, myself, in an isolated single-tab session: the error fires on the very first check, not just on re-checks. Same pattern exists on `/practice`'s debrief reveal (button/panel sharing `"practice-reveal"`) — not independently re-verified live this pass, but structurally identical code, so very likely the same bug.
- **Why it matters**: The verdict still renders (there's a non-animated fallback), so this isn't fully blocking — but the specific "wow" feature built this session (the button visibly expanding into its result) silently fails every single time in its current form. That's shipped effort producing zero user-visible payoff, plus a real framework-level error logged on the app's most-used interaction.
- **Fix**: The experimental API's shared-name matching is proving unreliable even in the simple case. Either restructure the name hand-off so button and panel never simultaneously report the same string in a way React's bookkeeping catches (may need to test with a key-forced remount rather than a prop-toggled name), or — the more defensible choice given this is bleeding-edge/experimental — drop the shared-name morph for this pairing and keep the plain CSS reveal (`.animate-reveal-up`) that was already proven reliable, reserving `ViewTransition` for the cross-route navigation crossfade that tested clean.
- **Suggested command**: `/impeccable overdrive` (to rework) or `/impeccable polish` (to revert to the reliable fallback)

**[P1] Verdict/debrief panel renders off-screen with no auto-scroll, at the highest-stakes moment in the product**
- **What**: After clicking "Check Message" or "Finish & See How I Did," the result (`app/check/page.tsx` line 444, `app/practice/page.tsx` line ~244) renders below the already-full-height input/activity cards, with no scroll cue. Reproduced live: after submitting a test message, the screen showed no visible change until manually scrolled. Contrast with Practice's in-chat messages, which do auto-scroll via `chatEndRef.current?.scrollIntoView()`.
- **Why it matters**: This is the exact moment the product exists for — someone anxious about a message, waiting to learn if they're being scammed. A silent, static screen at that moment reads as "did this break?", not reassurance.
- **Fix**: Add a ref + `scrollIntoView({ behavior: 'smooth' })` when `result`/`debrief` is set, mirroring the pattern already used for practice chat.
- **Suggested command**: `/impeccable polish`

**[P2] The Practice debrief leaks a literal "None" into the UI instead of omitting the empty section**
- **What**: In a live Practice Studio run, "Worth watching for next time" rendered with a single bullet reading "• None" instead of being hidden. The guard (`debrief.missedCues?.length > 0`) only catches a truly empty array — the API returned `["None"]`, a non-empty array containing that literal string.
- **Why it matters**: Small, but exactly the kind of loose end that makes a product feel unfinished even when the surrounding design doesn't — a user who did everything right sees a stray placeholder word instead of clean positive reinforcement.
- **Fix**: Filter `"None"`/`"none"` client-side before the length check, or fix the debrief prompt/schema to return an empty array when there's nothing to flag.
- **Suggested command**: `/impeccable harden`

**[P2] Signup has no password-confirmation field, inconsistent with the password-reset flow**
- **What**: `app/signup/page.tsx` has a single "Password" field; `app/forgot-password/page.tsx` requires "New password" **and** "Confirm new password" for the same underlying action.
- **Why it matters**: A typo at signup with no confirmation means the user doesn't discover it until a failed login later — for this audience, an unexpected lockout could itself feel like something's wrong with their account. Also a direct internal inconsistency (heuristic 4).
- **Fix**: Add a "Confirm password" field to signup, matching the pattern already built for reset.
- **Suggested command**: `/impeccable harden`

**[P2] No way to browse or revisit individual past checks**
- **What**: `/check` and `/account` show only aggregate counts. Second-opinion requests get a full history list (`app/account/page.tsx`); checked messages don't, despite the product asking users to log outcomes on them.
- **Why it matters**: Undermines the outcome-logging feature's value and hurts recognition-over-recall — no way to answer "did I already look at this?"
- **Fix**: Add a checks-history list to `/account`, reusing the pattern already built for second-opinion requests.
- **Suggested command**: `/impeccable layout`

**[P3] Manipulation-tactic labels have no inline definitions**
- **What**: Tactic chips (Urgency, False Authority, Fear, Isolation, Reward) show a name and percentage with no explanation. "Isolation" in particular isn't self-explanatory out of context.
- **Why it matters**: A first-time or less scam-literate user has to infer meaning; the chip itself doesn't teach anything on its own.
- **Fix**: A lightweight tooltip or one-line definition per tactic.
- **Suggested command**: `/impeccable clarify`

## Persona Red Flags

**Jordan (Confused First-Timer)** — close to the product's actual core audience.
- After submitting a check, Jordan sees "Checking…" then nothing visibly changes (result off-screen, no scroll). Uncertain whether the tool worked, Jordan may re-click the still-enabled button rather than scroll down, risking a double-submit.
- Tactic chips ("Isolation," "False Authority") are unexplained jargon-adjacent terms with no tooltip or glossary.
- What works for Jordan: text-labeled nav throughout, plain-language verdict labels, and live-call mode's "you can hang up right now" reassurance placed *before* the input field — genuinely well-tuned to this persona's anxiety level.

**Casey (Distracted Mobile User)** — realistic proxy for "checking a text while it's actively happening."
- No visible state-persistence check exists for `inputText` if Casey gets interrupted mid-check (call comes in, tab backgrounds) — plain React state wouldn't survive a tab kill on mobile, and no localStorage draft-save was found in the input flow.
- What works for Casey: the OCR photo-upload path means Casey can screenshot a text and skip typing entirely.

**Riley (Deliberate Stress Tester)** — worth applying given the financial/safety stakes.
- Outcome-logging ("It was a scam") succeeded for an anonymous (not-logged-in) session and displayed "Thanks — noted in your history" — but an anonymous user has no `/account` equivalent to actually see that history, and no warning that it's session-scoped rather than durably saved.
- Untested but worth probing: does refreshing mid-Practice-Studio-conversation silently lose the whole chat? `messages` is plain React state with no persistence found.

## Minor Observations

- `/account`'s stats briefly render "0 / 0" before the async fetch resolves — a flash of "you have no history" for a returning user, worth a loading state instead of a bare default.
- New-signup users' pre-signup anonymous check/practice history correctly carries into the new account (verified live), but nothing on screen tells the user this happened — not broken, but worth a small confirmation touch for a first-timer wondering "is this a fresh account?"
- Password fields across login/signup/forgot-password all correctly set `autoComplete` attributes — good, easy-to-miss detail many forms get wrong.
- `RiskDial`'s `aria-label` ("Overall pressure: N out of 100") is a solid accessibility touch, easy to miss in a quick pass.

## Questions to Consider

- The verdict panel currently reveals everything (dial, tactics, next-step, second-opinion CTA, outcome logging) at once — what would it feel like to stage this, so the first thing a panicked user sees is *only* the verdict and next step, with supporting detail available a beat later or via "show details"?
- Anonymous users get working, persisted activity counts and outcome-logging with no visible place to review that history — intentional scope-limiting toward signup, or an oversight? If intentional, should the confirmation copy say "noted for this session" rather than the more permanent-sounding "noted in your history"?
- Given the product's own philosophy is explicitly anti-manipulation-tactics — is a real-time "Reading message… 73%" progress sweep during OCR worth double-checking it doesn't unintentionally read as its own kind of urgency cue during an already-stressful moment?
