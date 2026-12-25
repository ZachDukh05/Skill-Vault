# story.json

The writer fills this file. `build_story_pdfs.mjs` makes both PDFs from it and from the real difference in git.

`node build_story_pdfs.mjs story.json --plan plan.md --out <folder>`

`repos` points at each working copy and the commit to compare with. A path is relative to the folder of `story.json`. New files must be known to git (`git add -N`).

Text in backticks shows as code. A step's number comes from its position. The code on a card is read from git, never typed. A note is attached to the one changed or nearby line that contains its `line` text.

```json
{
  "id": "S-1", "title": "", "area": "", "subtitle": "", "branch": "", "pattern": "private PDF only",
  "goal": "who does what, and what they see",
  "flow": [{ "title": "", "text": "one hop, with its step numbers" }],
  "outcomes": [{ "kind": "pass", "title": "PASS", "text": "" }, { "kind": "fail", "title": "FAIL", "text": "" }, { "kind": "system", "title": "SYSTEM ERROR", "text": "" }],
  "criteria": [{ "id": "C1", "requirement": "word for word", "design": "" }],
  "untouched": [""], "reused": [""],
  "repos": { "app": { "path": "../app", "base": "main" } },
  "build_order": [""],
  "phases": [{ "name": "", "summary": "", "steps": [{
    "repo": "app", "file": "path from the repo root", "handoff": "what it calls next", "summary": "the exact change",
    "a": "role and how it works before", "b": "what changes and what stays", "c": "why this design",
    "say": "one sentence to say aloud", "if_missing": "what would break",
    "notes": [{ "line": "text found on one line", "note": "syntax in plain words, and why" }],
    "ask": { "q": "", "a": "" },
    "hunks": [1]
  }] }],
  "skip": [{ "repo": "app", "file": "", "reason": "generated file" }],
  "checklist": [""]
}
```
`ask`, `hunks`, `skip`, `build_order` and `handoff` can be left out. Use `hunks` only to split one long file over several cards.

The script refuses to build when a changed file has no card, a part of the change is on no card or on two, a note matches no line, a card with a code change has no note, a step's file is missing from the plan, or the reviewer PDF contains private wording. The wording of each criterion's `requirement` is not scanned, because it is quoted word for word; machine paths are refused there too.
