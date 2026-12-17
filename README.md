# Alcovia Assistant Tool Service

<!-- demo:start -->
[![API Tests](https://github.com/priteshkittur/alcovia-assignment/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/priteshkittur/alcovia-assignment/actions/workflows/test.yml) · [Postman collection](docs/Alcovia.postman_collection.json) · [2-minute demo](docs/Alcovia-demo.mp4)

Run the collection in order on a disposable local server. It resets all action history.
<!-- demo:end -->

An HTTP service exposing eight tools for student discovery, roadmaps,
sessions, progress, FAQs, rescheduling, coach escalation and feedback.

## Running locally

Requires Node.js 22+ and npm.

```bash
npm ci && npm start
```

The server runs at `http://localhost:3000`. Set `PORT` to override it.

- `GET /tools` returns tool descriptions and argument schemas.
- `POST /tools/<tool_name>` executes a tool.
- `POST /reset` restores the original dataset and clears action history.
- `npm test` runs automated tests.
- `npm run audit:data` inspects the supplied datasets.

## Data findings and decisions

- **Authorization:** P004 has two children, ST008 has two parents,
  and C02 has two students named Aarav. Access is verified against
  both sides of each relationship before searching or returning records.
- **Privacy:** Responses explicitly select permitted fields. S010 contains
  instructions embedded in an internal note. Internal notes are excluded
  from tool responses, including coach responses.
- **Dates:** All time-dependent decisions use `meta.json`. S006 is marked
  scheduled despite being in the past. S007 uses UTC. Three progress
  entries use DD/MM/YYYY and are normalized before filtering.
- **Missing and conflicting records:** ST015 has no roadmap or progress
  entries. Missing roadmaps return `not_found`, while empty progress
  returns an empty list. ST002's roadmap and progress log L057 disagree.
  Each tool preserves its own source.
- **FAQ retrieval:** Newer versions supersede duplicate questions.
  F017 and F018 replace F002 and F003 respectively. Internal FAQs are
  restricted to coaches. Matching uses deterministic topic rules and
  may miss unfamiliar paraphrases.

## Action policies

Rescheduling requires an active student, a scheduled future session,
12 hours of notice before the original start and a maximum of three
successful changes per student per request month. Student and mentor
overlaps are rejected. New bookings during the December 30–January 3
break are blocked, while existing records such as S068 are preserved.

Successful actions are appended to `actions_log.jsonl`. Reschedules
are replayed at startup. Escalations and feedback are recorded locally
without sending external messages.

## Scope and assumptions

Caller authentication happens upstream. The service verifies supplied
identities and relationships. It assumes a single server process and
no earlier unrecorded reschedules. The reset endpoint is intended for
local evaluation. Tests cover supplied examples, authorization boundaries,
inconsistent records, scheduling conflicts, action history and recovery.