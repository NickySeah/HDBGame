# First keys

A browser game about getting an HDB flat. You play one couple from the first group chat to the first night at home, by BTO or resale, and leave with a checklist for real life. 3D cutscenes play at the start and after the big moments, good and bad.

This is a learning game, not advice. An HFE letter decides anyone's real eligibility.

## Run it

```
npm install
npm run dev      # play while you edit
npm test         # rules and 1,500 random playthroughs
npm run build    # one file: dist/index.html
```

## Where things are

- `src/facts.ts`: every price, limit and rate, with its source and the date it was checked. Update rules here.
- `src/engine/`: the sums for loans, grants, the ballot and time.
- `src/story/`: scenes, choices, events, explanations and the ending.
- `src/three/`: the 3D people (`person.ts`), places (`sets.ts`), camera and lights (`stage.ts`) and every cutscene (`films.ts`).
- `src/ui/`: screens, and drawn pictures for devices without 3D.

The game plays a cutscene, then choices, then the next cutscene. `filmFor` in `films.ts` decides which choice leads to which one. Players who ask their device for less motion go straight to the choices.

Recheck `src/facts.ts` around each HDB sales exercise.
