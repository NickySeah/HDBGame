# First keys

A browser game about getting an HDB flat. You play one couple from the first group chat to the first night at home, by BTO or resale, and leave with a checklist for real life. 3D cutscenes play at the start and after the big moments, good and bad.

This is a learning game, not advice. An HFE letter decides anyone's real eligibility.

## Run it

```
npm install
npm run dev      # play while you edit
npm test         # rules and 1,500 random playthroughs
npm run build    # dist/index.html and dist/3d/, upload both
npm run build:preview  # the same, for hosts that refuse .glb files (the Claude preview does)
```

## Where things are

- `src/facts.ts`: every price, limit and rate, with its source and the date it was checked. Update rules here.
- `src/engine/`: the sums for loans, grants, the ballot and time.
- `src/story/`: scenes, choices, events, explanations and the ending.
- `src/three/`: the 3D people (`person.ts`), HDB blocks (`hdb.ts`), estate and building site (`outdoor.ts`), rooms (`rooms.ts`, `sets.ts`), sky and sun (`sky.ts`), camera and quality (`stage.ts`) and every cutscene (`films.ts`).
- `public/3d/`: models, textures and baked room light. Fetched only when a scene needs them.
- `tools/3d/`: the scripts that made `public/3d/`.
- `src/ui/`: screens, and drawn pictures for devices without 3D.

The game plays a cutscene, then choices, then the next cutscene. `filmFor` in `films.ts` decides which choice leads to which one. Players who ask their device for less motion go straight to the choices.

Recheck `src/facts.ts` around each HDB sales exercise.

## Keeping it light

- The light in every room is worked out in advance and stored as a picture (`bedroom_dawn_awake.webp` and so on), so the player's device only looks it up.
- A whole estate is drawn as about 90 batches. Far blocks are flat pictures of the near ones.
- Shadows of buildings are drawn once per shot. Only shots with people redraw them.
- Still scenes run at half the frames, and stop when off screen.
- "Graphics" on the first page and at the foot of the game picks Best looking, Balanced or Fastest. Automatic starts from the device and steps down when frames get slow.
- Devices without 3D, or where the files fail to load, get the drawn pictures.

## Credits

All 3D sources are public domain (CC0): people from [MakeHuman](http://www.makehumancommunity.org), furniture, bark and some surfaces from [Poly Haven](https://polyhaven.com). Everything else was made for this game.
