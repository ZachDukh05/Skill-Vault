---
name: open-questions-teams
version: 3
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

## Ask
1. Paste three real chat messages you have sent, with names removed. (Optional. Without them: a short greeting, plain sentences, no emoji, and the "sounds like your samples" check is not applicable.)
2. Who is your business contact and who is your senior developer contact, by role?

## Build
One file, `SKILL.md`, with front matter (`name`, and a `description` with the triggers), a **Voice** section built from Ask 1 (greeting, length, punctuation, contractions, emoji or none), F1 to F4 as pointers, and these rules, word for word:

> First compare the plan with every AC, comment and screenshot, and check that the files it names exist. A gap the ticket already answers goes in a "fix the plan" list, not to a person.
> Collect every open item. Drop what code, docs or the ticket already answer. Sort the rest: you can check it yourself (give the file, search or click, and do that first); business (what the user sees, wording, scope, priority, conflicting ACs); senior developer (which layer owns it, reuse or new, patterns, release risk); someone else (name the role, no draft).
> Mark each as blocking or can-assume. Each question carries a default: "I'm planning to do X unless you say otherwise."
> Business messages use no class, table, queue or protocol words, and quote the confusing AC exactly.
> Developer messages name the real file or story, give the options and your pick. The message goes out under the user's name: write "I checked" or "I saw" only for things the user confirmed. For something only you opened, write "the code in <file> does X" and list it for the user to verify before sending. From documents, write "our docs say". If nobody has looked at the code, it is a check for the user, not a question for the developer.
> Open each message with a greeting, what you are working on and the ticket link. End on a short direct question.
> One message per person, at most 3 questions; the rest go to the parked list. Put it as your own intention, never "the plan says". Mark HOLD on a draft that depends on a pending check. No headings, bold or bullet lists, and never mention AI, the plan file or tags.
> Output a private table (question, audience, blocking, why it matters, fallback, where each claim came from), the drafts, the parked list, then the "fix the plan" list. Never send. Pause only the blocked steps.

Size limit: 450 words.

## Test
| try this | pass looks like |
|---|---|
| "Draft the open questions" on a past plan | Items answerable from code are not sent; every claim in a draft has a source in the table |
| Read the business message aloud | No technical words; sounds like the user's samples |
| "Summarise this plan" | Skill does not trigger |

## Refresh
When your contacts change or a draft stops sounding like you. Re-check F1 and the voice samples.
