# Pineapple Defense v2 playtest plan (draft)

Copyright (c) 2026 LFC Foundry. MIT License (see LICENSE).

**What it is and how it works.** A short, lean plan for putting the v2 cannon game in front of real players and finding out whether the where-to-hit puzzle is fun, readable and fair. It replaces the plan in draft PR 65, which was written for the Nov 14 game (slingshot, point-and-release control, Cheer, cart experiment). Nothing in it has been run: there are no player results yet, and none are claimed here.

**Why it exists.** The owner's own v2 decisions (docs/pineapple-defense-design-v2.md, approved 2026.11.20) came from one person's play. Before the rebuild ships, a few more hands should confirm the puzzle reads at a glance and the pineapple counts are neither trivial nor frustrating. The rest follows below.

## 1. What changed from the PR 65 plan

| PR 65 (old game) | This plan (v2 on main) |
|---|---|
| F0 old flick vs N0 point control vs N1 cart | One game: tap and swipe cannon, finite pineapples, no comparison arms |
| Cheer meter, helpers, cooldown pressure | Removed in v2, so not tested |
| 12 novice participants, counterbalanced, gates in percent | 4 to 8 players, observation first, no statistical gates |
| Needs a frozen prototype | Uses the unlisted `/v2-test/` page, which keeps its own save |

PR 65 stays open as a record. Its protocol ideas that still fit are kept: consent for children, anonymous records, never tuning between participants inside a round.

## 2. Standing rules the study must respect

No sounds, no aim assist (no lock-on, no bending toward penguins, no aim line), no pinch zoom, no punishing mechanics, offline, no accounts, no network. The worst case matters most: judge by the hardest moment (15 penguins with fish, gulls and every effect), not averages. A feature stays only if it adds fun.

## 3. Questions to answer

1. **Readable:** within about 10 seconds of a huddle or stack appearing, can a new player point at where they would hit?
2. **Fun:** do they want another wave, and do they say why in their own words?
3. **Count:** are the pineapple counts too easy, about right or too tight? (A computer player cleared huddles with 5 to 6 of 9 and stacks with 0 to 1 to spare.)
4. **Fair:** does a snowball freeze (1.5 s) feel like a gentle surprise or a punishment? Ice props and sled trains are not built yet, so they are out of scope.
5. **Control:** tap vs swipe: which do they use, and does any miss feel like the game's fault instead of theirs?
6. **Worst case:** does the busiest wave stay smooth on the player's own device?

## 4. Before any player sees it (non-human checks, about 15 minutes)

1. Run `python3 -I tools/qa.py --ff` on the current main; add WebKitGTK 2.54.5 last, one browser at a time, printing each version. Functional pass only: this is not a speed claim for any device.
2. Open `/v2-test/` fresh and confirm it loads, shows the device line, and Copy results works.
3. Freeze the exact tester version and record its date and time. Do not change it between participants.

## 5. Session script (about 12 minutes per player)

1. 1 min: say only "tap or swipe to fire pineapples at the penguins." No tips.
2. 6 min: play huddles (stage 1 pattern), then stacks (stage 2 pattern). Watch silently. Note first shot, hesitation, taps that miss, and whether they try the swipe.
3. 2 min: the snowball moment (stage 3 to 5 difficulty), if reachable.
4. 3 min: ask the same five questions to everyone: What did you try to do? What was the best shot? Was anything unfair? Would you play again? What would you change? Then "too easy, about right or too hard?"
5. Press Copy results and keep the text with the anonymous ID. Do not ask for a name; children need a parent or guardian present and agreeing.

## 6. What counts as a finding

- Two or more players stuck or confused at the same spot is a readability problem. Fix it before more players.
- Anyone who says "that was unfair" about a snowball is a fairness problem, however rare.
- A player who stops early and cannot say why is worth a follow-up question, not a conclusion.
- With 4 to 8 players, report counts and quotes, never percentages. One strong complaint is still a finding.

## 7. What the owner would do (about 40 minutes of his time in total)

1. **Tap one card** to approve this plan (about 1 minute).
2. **Play the `/v2-test/` page himself on his phone** for 10 minutes and press Copy results (this is the cheapest first round).
3. **Hand the phone to 2 to 4 people** (one child with a parent, two adults) for about 12 minutes each, say only the one sentence in section 5, and watch. He can use the question list on the page, or tell me what he saw.
4. **Paste the Copy results texts back** (about 5 minutes).

I would then write a one-page summary: what was clear, what was confusing, count tuning, and a recommendation. I cannot run human players myself.

## 8. Limits

Few players, one device type, self-selected friends and family, and a test page rather than the shipped game. It can find problems and tune counts. It cannot prove v2 is more fun than v1, and it says nothing about speed on other devices.
