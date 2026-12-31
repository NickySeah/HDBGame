# BTO life simulation: plan for the first playable draft

**Goal:** a browser game that takes one couple from "a friend got a BTO" to their first night at home, using real HDB rules.

**Spec:** the approved "Game design" tab of [HDB and BTO: what the game needs to know](https://claude.ai/artifact/HCjU2mz9YL1RJqQHCuoiS5).

**Architecture:** three layers. `facts.ts` holds every figure with its source. `engine/` turns facts into sums and has no story in it. `story/` is a list of scenes, each a pure function of the game state. `ui/` only draws the state and passes choices back.

**Tech:** TypeScript, React, Vite, Vitest. No server.

## Constraints

- Every HDB figure lives in `src/facts.ts` with a source and a checked date. Made-up amounts are marked as game estimates.
- One turn is one month. Cash and CPF are separate.
- No mistake is a dead end: every scene always has at least one choice that can be tapped.
- Works at 360 px wide, by keyboard, and with reduced motion.
- No sign-up. The design aims for 15 to 20 minutes; this draft runs about 10, progress saved on the device.

## Tasks

- [x] **1. Facts and sums** (`facts.ts`, `engine/money.ts`, `engine/ballot.ts`). Tests: stamp duty on $400,000 is $6,600 and on $345,000 is $5,100; HDB's sample legal fee is $239.80; a $300,000 loan is about $1,361 a month; grant bands; ballot odds match the design table.
- [x] **2. State and time** (`engine/state.ts`). Tests: a month adds the right CPF; CPF rate drops above 35; payments use CPF first but respect the cash minimum.
- [x] **3. Story** (`story/`). Nine chapters, the resale branch, events and the ending. Test: hundreds of random playthroughs across all starts always reach an ending, never get stuck, and never go below zero.
- [x] **4. Screens** (`ui/`). Setup, scene, outcome, terms, ending and checklist.
- [x] **5. Play it through** in a browser on phone and laptop sizes, then build a single-file preview.

## Review focus

1. Refreshing mid-game should resume at the same scene.
2. A damaged or blocked save should start a new game, not crash.
3. Tapping a choice twice quickly should count once.
4. A couple who cannot pay a bill should be offered a way through.
5. Blank or very long names should not break the layout.
