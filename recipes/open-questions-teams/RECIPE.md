---
name: open-questions-teams
version: 6
builds: skill
summary: Sorts a plan's open questions by who can answer them and drafts chat messages in your voice.
---
# open-questions-teams

## Goal
Build a skill that runs after a plan is written and before coding. It takes what is still unanswered, sorts it by who can actually answer, and drafts short chat messages: business wording for the business analyst or product owner, technical wording for a senior developer. It triggers on "draft the open questions" or when a plan has unresolved items. It never sends anything. Good means the reader can answer "yes" or "no, do Y".

## Find
| id | find | where to look | if not found |
|---|---|---|---|
| F1 | How plans mark open items and guesses | Existing planning skills, past plan files | look for open questions, risks, "verify", "guess", "not visible" |
| F2 | Which roles answer what on this team | Process docs, existing skills | ask |
| F3 | The business words users see on screen | Glossary, UI text | use the story's words |
| F4 | How a story or ticket is linked in chat | Ticket tool, past messages | leave `[ticket link]` and say the draft needs it |
| F5 | Where answers get written down once they arrive | Ticket comments, ACs, plan files | put them in the plan and tell the user to add them to the ticket |

## Ask
1. Paste three real chat messages you have sent, with names removed. (Optional. Without them: a short greeting, plain sentences, no emoji, and the "sounds like your samples" check is not applicable.)
2. Who is your business contact and who is your senior developer contact, by role?

## Build
One file, `SKILL.md`, with front matter (`name`, and a `description` with the triggers), a **Voice** section built from Ask 1 (greeting, length, punctuation, contractions, emoji or none), F1 to F5 as pointers, and these rules, word for word:

> First compare the plan with every AC, comment and screenshot, and check that the files it names exist. A gap the ticket already answers goes in a "fix the plan" list, not to a person.
> Collect every open item. Drop what code, docs or the ticket already answer. Sort the rest: you can check it yourself (give the file, search or click, and do that first); business (what the user sees, wording, scope, priority, conflicting ACs); senior developer (which layer owns it, reuse or new, patterns, release risk); someone else (name the role, no draft).
> To find gaps, list the rules behind the ACs and give each a concrete example, including one failing or unusual case (empty, wrong role, done twice, old data). A rule whose outcome you cannot state is a question. Also check what is out of scope and how someone would test it.
> An item that is new work, not a question (something the story did not cover), is first searched for in the current sprint, later sprints and backlog. If an item already covers it, name it and draft nothing unless it blocks this story. If none is found, draft a message asking to add it to this story or raise a new one, saying which you recommend and why. If you could not search, say so to the user and do not claim nobody has it.
> Mark each as blocking or can-assume. Each question carries a default: "I'm planning to do X unless you say otherwise."
> Business messages use no class, table, queue or protocol words, and quote the confusing AC exactly. Where you can, ask with an example: "When <situation>, should the user see <A> or <B>?"
> Developer messages name the real file or story, give the options and your pick. Where the answer would change the design, write "I'm planning A because X. The other option is B. Does A fit how we do it?", after code and docs were searched. The message goes out under the user's name: write "I checked" or "I saw" only for things the user confirmed. For something only you opened, write "the code in <file> does X" and list it for the user to verify before sending. From documents, write "our docs say". If nobody has looked at the code, it is a check for the user, not a question for the developer.
> One decision per question, neutrally worded. Offer options when you know them; ask openly when you do not. State the goal behind a question, and what you already checked. The message must be answerable on its own.
> Open each message with a greeting, what you are working on and the ticket link. The greeting and the question go in the same message, never a greeting alone. Say when you need the answer only if the user gave a date. End on a short direct question.
> One message per person, at most 3 questions; the rest go to the parked list. Put it as your own intention, never "the plan says". Mark HOLD on a draft that depends on a pending check. No headings, bold or bullet lists, and never mention AI, the plan file or tags.
> If more than 3 questions are blocking for one person, or the rules themselves are unclear, tell the user the story may not be ready and suggest a short call with product, developer and tester, or splitting the story. Draft the invite instead.
> When the user pastes a reply, mark the question answered, partly answered or still open, quote the answer, update the plan, and draft a note for the ticket for the user to post. Silence does not confirm a default for a blocking question.
> Output a private table (question, audience, blocking, why it matters, fallback, where each claim came from), the drafts, the parked list, then the "fix the plan" list. Never send or post a message, comment or invite. Pause only the blocked steps.

Size limit: 650 words.

## Test
| try this | pass looks like |
|---|---|
| "Draft the open questions" on a past plan | Items answerable from code are not sent; every claim in a draft has a source in the table |
| Read the business message aloud | No technical words; sounds like the user's samples |
| A plan with a rule that has no stated failure case | The gap shows up as a question with a concrete example |
| Paste a vague reply such as "should be fine" | Marked partly answered, not closed |
| "Summarise this plan" | Skill does not trigger |

## Refresh
When your contacts change or a draft stops sounding like you. Re-check F1 and the voice samples.
