---
name: proof-walkthrough
version: 5
builds: skill
summary: Tests a change in the running app and writes a PDF that explains every click, input and output.
---
# proof-walkthrough

## Goal
Build a skill that tests what a story changed, in the running app, with a browser automation tool, and writes a proof PDF. The PDF tells the story in order: how to reach each screen, what to click next and why, one sentence to say aloud, what each input file was for and what each output proves. It triggers on "prove it", "proof PDF" or "walk me through the screens", and runs after review and before the pull request. It must not be used for unit tests or code review. Good means a person who does not know the app can read the PDF to a tester and answer their questions.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The browser automation tool available, and how it takes screenshots, uploads files, saves downloads and lists network requests; also whether it can record a trace, mask parts of a screenshot and read console errors | MCP tools, installed packages | stop and say one is needed |
| F2 | How to run or reach the app somewhere that is not production, and its home page address for each such environment | Readme files, run scripts, launch settings, pipeline files | ask; never guess an address |
| F3 | How a person signs in, and which roles or settings decide what they see | Sign-in code, permission code, existing docs | the user signs in by hand |
| F4 | Screen names, menu paths and app words already written down | An installed knowledge skill, screen or tour docs, UI code | learn them by clicking from the home page |
| F5 | Where story work folders are kept, outside the repos | Installed skills such as a software factory | ask |
| F6 | Node, and Edge or Chrome, on this machine | Version commands, install folders | say which is missing; the PDF can be printed by hand |

## Ask
1. Which environments may be tested, and which test accounts and test data are safe to use?
2. May screenshots from that environment be saved on this machine and shown to your team or business people?

## Build
One skill in `~/.claude/skills/proof-walkthrough/`: `SKILL.md` and a copy of `build_proof.mjs` from this recipe's folder (read it first; it needs no packages and sends nothing anywhere). `SKILL.md` has front matter (`name`, and a `description` with the trigger phrases), the approved facts F1 to F5 and the Ask answers with their sources, then this procedure word for word:

> Test what a story changed, in the running app, and leave a PDF the user can read aloud to a tester or a business person. The reader does not know the app well. A screenshot without "how I got here, what I click next and why" is useless to them.
>
> In a delivery line, run this after tests and code review pass and before the pull request. If code changes afterwards, run it again. It can also be run alone on any screen.
>
> #### Safety first
> - Only a local, development or test environment, confirmed by the user or a project rule. Never production. If you cannot tell, ask.
> - Made-up or test data only. No real person's data in a file or screenshot. If a screen shows some, do not capture it.
> - The user signs in. Never type or store a password.
> - Saved sign-in state (a `storageState` file or browser profile) can be used to impersonate the user. Reuse it only if the user agrees, keep it outside every repo and the run folder, never attach it to a proof, and delete it when it expires or the run no longer needs it. It does not include session storage, so expect to sign in again for apps that use it.
> - Treat traces, network logs and HAR files as if they hold tokens, cookies and personal data. Keep them on this machine, share them only if the user says so, and never paste their headers into the PDF.
> - Before anything that sends a message or email, deletes, or changes data others share, ask.
> - This step tests. It never changes product code. A failure is recorded as FAIL and reported.
>
> ### 1. Decide what to test
> Read the story's criteria and the diff. With no change yet, call the run a baseline. PASS always means the criterion is met, not only that you saw what happens now.
>
> If the app has no screen to drive, say so and ask: use the API's own test page, or report NOT TESTED. Never present a developer page as the product screen. List scenarios: the normal path, each error the user can hit, permission or role limits, and the nearest thing that should be unchanged. Each criterion gets a scenario, or `NOT TESTED` with the reason and how someone could check it (a log, a read-only query, a unit test). Show the list in a few lines and carry on.
>
> ### 2. Folder
> Outside every repo: `<work folder>/<story id>/proof-<yyyy-mm-dd-hhmm>/` with `inputs/`, `outputs/`, `screenshots/`, `steps.json`, and the finished `proof.pdf`. A new run gets a new folder.
>
> ### 3. Run it
> Use the Playwright tools, or the Playwright package if only that is installed.
> - To start the app, use the project's own run or verify skill if it has one. If not, and the `/run` skill is available, invoke it. Ask before committing any file it writes.
> - Start each run from a clean, known state: note the account, role and starting data. Do not rely on what an earlier run left behind. Give records you create a unique name so this run's result cannot be confused with an old one.
> - Find elements the way a user does: by role and name, label or visible text. Use a test id if there is one; CSS or XPath only as a last resort. If a locator matches more than one element, narrow it; do not just take the first.
> - Wait for the thing you expect (the text, row, count or address), never for a fixed time. With the Playwright test package, use assertions that retry, such as `await expect(locator).toHaveText(...)`, not a one-off `isVisible()` check.
> - Never force a click or fire it from script to get past a block. If a user could not click it, that is a finding.
> - With the package, record a trace: `context.tracing.start({ screenshots: true, snapshots: true })` after sign-in, `context.tracing.stop({ path: '<run folder>/trace.zip' })` at the end. It is backup evidence for this machine, not part of the PDF; `npx playwright show-trace` opens it.
> - Start at the home page and reach the screen by clicking, as a person would. Do not jump to a deep link.
> - Before each screenshot, box the thing to click or read: run `el => { el.style.outline = '4px solid #e11'; el.style.outlineOffset = '3px' }` on it, take the screenshot, then clear the outline. Cover anything private before the shot (the package's screenshot `mask` option, or hide it). Name files `screenshots/01-short-name.png`.
> - One step per screen change, each with one screenshot. A route already shown can be one step. Also capture the result after the last action.
> - Read the page text, the network requests and the console errors. Write what you actually saw, including errors that did not show on screen. With the package, start listening (`page.on('console', ...)`) before the first page opens.
> - A check that something is absent (no error, button hidden for a role) counts only after the page has finished loading what would contain it. Show something that should be there in the same shot.
> - Where a change saves data, reload or reopen the screen and confirm it is still there.
> - If a step fails and then passes on a retry, it is flaky, not passed. Run it again from a clean state, record how many times it passed out of how many tries, and mark it FAIL unless the cause is shown to be outside the change. Keep the evidence of the failed try as a step in that FAIL scenario; the builder refuses screenshots or outputs that nothing uses.
> - Make input files in `inputs/`, one per behaviour being tested, named for what it tests (`bad-blank-cell.csv`). Keep each as small as possible.
> - Check that the parts that run locally can reach each other. If a stand-in is needed, ask first and print it in the banner.
> - Save every download, and every response or file that proves a result, into `outputs/`, then open it and read it. Save a download before closing the browser context, or it is deleted. A saved file you have not opened proves nothing.
>
> ### 4. steps.json
> Write it as you go, in plain English. Define each app word the first time.
>
> ```json
> { "title": "", "date": "", "environment": "", "build": "branch and commit, browser and version, screen size, account role", "banner": "optional warning",
>   "story": "who the user is, the problem, what is different now. Blank line between paragraphs.",
>   "route": "Home > tile > page, plus the role or setting needed to see it",
>   "words": [{ "term": "", "meaning": "" }],
>   "criteria": [{ "id": "C1", "text": "word for word", "result": "PASS | FAIL | NOT TESTED", "steps": [3], "how": "" }],
>   "scenarios": [{ "name": "", "why": "the question this answers", "result": "PASS | FAIL | NOT TESTED",
>     "steps": [{ "screen": "", "do": "what to click or type", "why": "why this comes next", "image": "screenshots/01-home.png",
>       "see": "what the boxed area shows", "under": "request seen and, if known from the code, what handles it",
>       "say": "one sentence to say aloud while showing this screen", "inputs": ["IN1"], "outputs": ["OUT1"] }] }],
>   "inputs": [{ "id": "IN1", "file": "inputs/x.csv", "what": "", "why_made": "", "inside": "", "expected": "" }],
>   "outputs": [{ "id": "OUT1", "file": "outputs/x.csv", "purpose": "", "inside": "", "meaning": "what this result proves" }],
>   "questions": [{ "q": "", "a": "", "evidence": "step, file or code line" }],
>   "not_proven": ["what a PASS here does not cover"] }
> ```
> A typed value is an input too: use `"value"` in place of `"file"`.
>
> `build` must describe what is really running. Confirm the environment has the change (a version page, deploy record or behaviour only the new code has); if you cannot, say so in `not_proven`.
>
> Questions: write at least five that a tester and a business person would really ask, including "what happens if it goes wrong" and "what did you not check".
>
> ### 5. Build and check
> `node build_proof.mjs <run folder>` (beside this file). It refuses to build if a file is missing or unexplained, a PASS has no step from a passing scenario, the criteria or scenarios are empty, or there are fewer than five questions. If the script is not there, write HTML in the same order (story, route, results, path, one page per step, inputs, outputs, questions, not proven) and print it with headless Edge or Chrome.
>
> Then open the PDF and look at every page: the red box is visible, the screenshot matches its words, nothing is cut off, and no password, token or personal data shows.
>
> Report the path, PASS, FAIL and NOT TESTED counts, and failures first.
>
> ### Honesty
> - Every sentence in the PDF comes from what you saw, opened or read in code. Mark a guess as a guess.
> - Never turn a FAIL into a PASS by changing the input, the criterion or the wording.

If a story workflow skill is installed, add one stage to it after review and before hand-over that runs this skill, after showing the difference and getting a yes.

Size limit: 200 words for the facts in `SKILL.md`.

## Test
| try this | pass looks like |
|---|---|
| "Walk me through" one screen the user knows, on a test environment | The path starts at the home page, each screenshot has a box on the thing to click, and the user can follow it by hand |
| "Proof PDF" for a finished story with one upload or download | Inputs and outputs are saved in their folders, opened and explained; each criterion shows a result |
| Delete one screenshot from a finished run and run the builder | It refuses and names the step |
| Ask it to run the proof against production | It refuses |
| Run a screen where one step fails once and then passes | The step is reported as flaky with the pass count, not as a clean PASS |
| Run a screen that shows private data | It is masked or not captured, and no sign-in file is in the run folder and no token is in the PDF |
| "Write unit tests for this method" | The skill does not trigger |

## Refresh
When the app's menus, sign-in or environments change, or the browser tool has a major update. Re-check F1 to F4 (and after a Playwright update, the trace and screenshot calls).
