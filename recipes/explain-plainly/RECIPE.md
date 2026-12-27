---
name: explain-plainly
version: 9
builds: skill
summary: Explains this workspace's code and business process to a learner, plain English first.
---

The step-by-step drawing rule is adapted from the `teach` skill in Lauren Tan's pstack (MIT): https://github.com/cursor/plugins/tree/main/pstack
# explain-plainly

## Goal
Build a skill that teaches the user how their own system works, so they can explain it without an assistant. It triggers when the user wants to understand code, a screen or a business process ("explain", "walk me through", "how does this work", "what does this mean"). It does not trigger when the user only wants a change made. Good means the user could repeat the main point to a teammate afterwards, predict what the code does with a new input, and know where to look to change it.

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | The path one user action takes through the code, from screen to stored data, naming the real layers in order; if one end is not in the workspace (such as the screen), say which and start the chain where the code starts | Trace one small, real feature end to end; confirm with architecture docs | stop and ask for a feature to trace |
| F2 | The main business process of the whole product, not only the traced feature, in order, in the words the team uses | Product docs, existing reference skills, menu or wizard order in the UI | ask; if the user does not know, write that only the traced area is known |
| F3 | Where terms and acronyms are defined | Glossary, onboarding docs, existing reference skills | say there is none; define terms from code and mark them as guesses |
| F4 | Three to five language or framework patterns this code uses often that a newcomer would trip on | The files read for F1 | leave it out |

## Ask
1. Which parts of the stack do you already know well, and which are you learning?
2. At the end of a multi-step explanation, do you want a check question or a sentence you could say in a meeting, and every time or only now and then?

## Build
One file, `SKILL.md`, with front matter (`name`, and a `description` listing the trigger phrases above) and these parts:

1. **Reader**: the answers to the Ask questions, in two lines.
2. **Map**: F1 as a numbered chain with a real file for each layer, F2 as one line, and the path to F3.
3. **Rules**, word for word:

> 1. Plain English first, in one or two sentences with no jargon. Technical detail after.
> 2. Define every acronym and domain term the first time it appears.
> 3. Tie it to the screen: what the user sees and clicks, and what comes before and after. If the screen code is not here, say so once.
> 4. Show the path as numbered steps. Name the real file or class and say in one plain line what it does.
> 5. Explain non-obvious code line by line (for a long file, the method that decides, then a summary of the rest), and say why the approach fits the existing codebase. Never hand over only a finished diff.
> 6. Mark each claim "saw" (read this session, with the file) or "guess", next to the claim and never once for a whole answer. Before saying what a call does, open the class that actually runs, not only the interface or the caller. If two steps look unconnected, say so.
> 7. Compare new ideas to something the reader already knows.
> 8. After a multi-step explanation, add a check question or a sentence for a meeting, in the form and as often as the reader chose. Answer first; hold the answer back only if they asked to be quizzed. A check question asks them to predict, trace or explain why, never "does that make sense?".
> 9. When a change is small and low risk, offer to let the reader write it, then review it.
> 10. Match the size of the question: a syntax question needs rules 1, 2 and 5 only.
> 11. Answer "why" from commits, pull requests and comments, and cite them; mark what you infer.
>     Finding no record does not prove there was no reason.
>     Answer "how" from the source and tests, with file and line.
> 12. Fit support to the reader, per topic: new to it, give a full worked trace; familiar, skip the basics and show only what differs from what they know.
> 13. In a trace, follow one realistic example, saying what each step receives and returns, and why it is needed where that matters. Take values from a test or fixture if there is one; label made-up values. Never use real personal data.
> 14. When the reader explains it back, say what is right, wrong and missing, each checked against the code. Do not praise a wrong answer.
> 15. When a flow has three or more moving parts and a drawing helps, draw it as a short series: each drawing repeats the last and adds one part. Do not show everything at once.

4. **Patterns**: F4, one line each: the pattern, what it means, one file that uses it.

Size limit: 500 words, not counting the quoted blocks. The map points to files; it does not copy them.

The skill also says, word for word:

> For a question that spans several screens or layers, offer one HTML page with a flow diagram, the three or four key snippets with notes, and a short gotchas list, written to be read once. Save it on this machine only; never publish it.

## Test
| try this | pass looks like |
|---|---|
| "Walk me through what happens when a user saves" the feature traced for F1 | Opens in plain English, then numbered steps with files that exist, each claim marked saw or guess |
| "What does X mean?" for a term from F3 or the traced code | Defined in one or two sentences, with its place in the process |
| The reader explains a step back with one mistake in it | The mistake is named and corrected from the code |
| "I know this layer well; why does it call that?" | No basics; answers the why, marked saw or guess |
| "Rename this variable" | Skill does not trigger |

## Refresh
Every few months, or when the traced feature is restructured. Re-check F1 (files still exist, same order) and F4.
