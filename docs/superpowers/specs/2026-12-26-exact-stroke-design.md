# Exact stroke: design

`edge: 'exact'` is a discrete, family-wide parameter of the sans library; the libraries that dress its skeletons (Osario, Sigilo) read it too. Absent or `'classic'` draws as always, so saved fonts do not change; new sans projects carry `exact`.

## Why

The classic stroke offsets each skeleton piece by the thickness of the pen and joins the results. With an inclined pen the thickness changes with the direction, and that change was left out of the direction of the edge: every join came out slightly broken. Smoothing afterwards turned each break into a wave, seen as teeth of the curvature comb on the other side.

## How

- **Edge** (`packages/engine/src/edges.ts`). The edge of a pen of thickness w(φ) = H + (V − H)·sin²φ is p ± (h·n − h′·T), h = w/2. It is sampled and fitted with one least-squares cubic per skeleton piece, so every weight has the same points and masters blend.
- **No events.** A cut, a crossing or a choice between two solutions appears at one weight and not at the next, and the letter jumps. Everything is a construction that changes little when its input does: folds stay as loops inside the ink, `trim` walks the edge back to the cut, `fitted` averages over squarenesses.
- **A pen that does not fit** (`packages/engine/src/skeleton.ts`). `room` measures what is left of the inner edge along a quarter. As it runs out, `fitted` changes the squareness; `thinned` then lets the pen give way inside, by a fifth at most. The outside stays where it is. A letter whose turn is shorter than the pen needs gets a minimum width (J, &, ß) or starts turning earlier (the tail of the y).
- **Diagonals.** A rising diagonal is thinner than a falling one. Near the vertical one turns into the other gradually (`diagW`), and `diagFit` goes half the way at each guess, so that it settles.
- **Tapers.** A curve takes the lean of the tapered straight beside it only as far as it does not swell (`taken`); a steeper taper keeps its corner.

## Rules for changing it

- A letter that writes its own quarters takes the squareness from `fitted` and the thickness at the extreme from `giving` (`glyphs/shapes.ts`), never `c.k` alone.
- Anything that differs from classic asks `c.pen.edge === 'exact'`, or `typeof c.kScale === 'number'` (classic) where it needs the measures of the pen.
- Measure jumps as distance between shapes over a sweep of the weight and of each knob, never as area. `edges.test.ts` holds the limits; `fairness.ts` finds dents, cusps, kinks and points, and `run_checks` reports them.

## Known limits

- A little over twice the cost of classic per master. The profile is all edges: each is worked out once per stroke and pen (`edgesOnce`), and the accents of a letter share its drawing (`drawnBase`), so a stroke or a context must never be changed after it is drawn. Fewer samples in `room` moved points by up to 7 units and were left out.
- Moving several knobs at once still gives some small jumps (9 in 981 random combinations, none over 10 units; the largest in £, æ and œ).
- A trace of a wave in the bold s of Neutra and Condensada.
