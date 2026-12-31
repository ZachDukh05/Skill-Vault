---
name: story-deliverables
version: 11
builds: skill
summary: Three matching outputs per story: a plan, a PDF for reviewers and a private PDF for the author.
---
# story-deliverables

## Goal
If a knowledge skill you are keeping already holds these output rules, do not build a second skill. Add the script instead, as described under "An existing skill" below; the rules stay where they are.

Build a Claude Code skill that produces the same three outputs for every story: an implementation plan before coding, then a reviewer PDF and a private author PDF after the tests pass. It triggers when the user starts planning a story, or asks for the PDFs. It holds the output rules only. If another installed workflow runs the story, such as a software factory, that workflow writes the plan and this skill only supplies its format. Offer to name this skill in that workflow's list of installed skills. Knowledge about the system belongs in a separate knowledge skill, so questions about the system never load these rules. Good means all three outputs describe the same design and the author can answer review questions from the private one.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The existing rules and example PDFs for these outputs | Any example the user has already named, then skill folders for Claude Code (`~/.claude/skills`, `.claude/skills`) and for other agents used before, and their reference folders | ask for one example the user likes |
| F2 | Rules in F1 that contradict each other, or contradict the examples | Compare them line by line | say there are none |
| F3 | How PDFs are made on this machine | Existing skills, installed browsers | ask |
| F6 | Node and git on this machine | Version commands | make the PDFs without the script and say so |
| F4 | Where plans and PDFs are saved, outside the repos | Existing skills, past outputs | ask |
| F5 | The knowledge skill to read before planning | Installed skills | plan from code only and say so |

## Ask
1. For each contradiction in F2, which rule wins? Recommend the one the example PDFs follow.
2. Who reads the reviewer PDF, and does your team have rules on saying AI helped? Follow them.

## Build
One `SKILL.md` in `~/.claude/skills/<skill-name>/`, with front matter (`name`, and a `description` with the triggers), the answers to F1, F3 and F4, and these parts. Keep the example PDFs as files the skill points to. Copy `build_story_pdfs.mjs` and `FORMAT.md` from this recipe's folder beside it (read the script first; it needs no packages and sends nothing anywhere). The PDFs are made by writing `story.json` and running the script, never by writing page layout by hand. Set the labels and banned words at the top of the script to match F1 and the answers.

1. **Plan**, before coding: acceptance criteria one by one, what is reused and what is new with the reason and the document or nearby code that puts it there, files in the order the code runs, package or build order, a named test per criterion, the other approach considered and why not, open questions. If the change looks too large to review in one sitting (a few hundred changed lines or more), say so and offer a split, with refactors and renames apart from behaviour changes.
2. **Reviewer PDF**: goal, end-to-end flow, criteria table, then one card per changed file in the order the code runs. Each card has a step number, the file, and [A] role and how it works before, [B] what changes and what stays untouched, [C] why this design. No code, no speaking notes, no sign that a private copy exists. The goal says why the change is needed, not only what it does, and names the step to read first (where the main design is). Each criterion's design names the test that proves it. Known limits are stated in [C] of the card they belong to. The checklist holds what a reviewer should check for this change, not generic advice.
3. **Author PDF**, clearly marked private: the same steps, numbers and A, B, C text, plus for each card one line to say out loud, what breaks if this change were missing, likely review questions with answers, and the changed lines with comments explaining the syntax and the reason. Test files included. Each card fits on one screen: the script continues a long change on further pages under the same step number.
4. These rules, word for word:

> 1. Make the PDFs only after the tests have run, and only from the real difference in source control. Never rebuild code from memory or from the plan.
> 2. If the code departed from the plan, update the plan first, then make the PDFs.
> 3. Write the design as it is now. Do not claim or imply it was written before coding.
> 4. Before finishing, compare the three: same design (PDF steps are files, so they need not match the plan's step numbers), same types, same status codes, same file list. List any mismatch and fix it.
> 5. Scan the reviewer PDF for secrets, user names, machine paths and anything meant only for the author.
> 6. Say a test passed only if you saw it run. Name anything not tested.
> 7. While writing each card, reread its change as a reviewer would. If you find a fault, fix it, rerun the tests and regenerate.
> 8. If review comments change the code, update the plan and regenerate both PDFs.

### An existing skill
Copy the two files into a `scripts/` folder in that skill. Change only the step that makes the PDFs, so that it writes `story.json` as `FORMAT.md` describes and runs the script. Set the labels at the top of the script to match the rules and examples already there. Back the skill up, show the difference and get a yes. Then run one finished story both ways and compare the PDFs before keeping the change.

Size limit: 700 words for `SKILL.md`.

The skill also says: after tests pass and before the PDFs are written, invoke the `/code-review` skill at medium effort (never `ultra`, which can bill extra) if it is available, and `/security-review` when the change touches sign-in, permissions, user input or personal data. Fix or list each finding. Skip either review if this exact diff already had it in this work; use those findings. In the desktop app and on the web, `/code-review` runs inside the current chat and sees how the code was written, so there give the code review to a fresh subagent with only the diff, the acceptance criteria and the repo rules.

## Test
| try this | pass looks like |
|---|---|
| "Plan this story" on a finished story | Only the plan is made, with no PDFs |
| "Make the PDFs" on the same story's real difference | Both PDFs, same step numbers, every changed file has a card |
| Compare all three outputs | No design mismatch, or each one listed |
| Remove one card from `story.json` and run the script | It refuses and names the file |
| Read only the reviewer PDF's goal and criteria table | It says why the change exists, where to start and which test proves each criterion |
| "How does this feature work?" | Skill does not trigger |

## Refresh
When the user changes how they like the outputs, or a reviewer complains. Re-check F1 and F3.
