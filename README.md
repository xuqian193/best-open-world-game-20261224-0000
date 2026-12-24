# TUSKLINE — scout the ice, the herd follows your line

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/xuqian193/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/xuqian193/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open world game for the make.fun
[best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000)
bounty. A thawing ice plain, 5,600 × 4,000 m, and one rule that changes
every route:

**The herd treads where you trod.** You are the red-coated scout. Walk
first and lay the red line; 18 mammoths follow your exact trail in
lanes. Ice has a thickness field — bunch the column on a melt channel
and the plate cracks, then breaks. Spread them wide and the load per
hoof drops, but the column slows and the thaw front creeping from the
south gains on the calves.

- **6 crossings** — stream 14–16 of 18 mammoths through each gate ring,
  from First Crack to North Shore, across 6 named regions.
- **Forks priced from the ice itself** — the cut (short, rotten) vs the
  thick-ice road (long, holds), sampled live from the thickness field.
  Press 1 or 2; the gold route redraws.
- **On foot or by sled** — walk the precise line, or ride the wind sled
  to scout ahead while the herd hurries behind you.
- **12 named landmarks** to chart (Whalebone Arch, Pressure Cathedral,
  Mast of the Kestrel…), forage patches, rest camps, a migration map
  that matches the world, generated wind/trumpet/crack audio.

## Play

Serve it: `node serve.ts`, then open http://localhost:8080 — static
files, no network request, no build step.

WASD / arrows walk · **Shift** hurry · **E** mount the sled ·
**F** spread or bunch the herd · **1 / 2** choose at a fork ·
**M** migration map · click sets a waypoint · P pause · N mute · R restart.

## Build / verify

- `node --test tests/game.test.mjs` — mechanism tests (ice field, crack
  stress under spread vs bunched herd, trail following, fork pricing,
  crossing gate, landmark discovery, thaw front).
- `node shoot.mjs` — re-render the four screenshots from seeded states.
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` — build the
  dossier exactly as the grader does.

MIT licensed. All names, art and sounds are original to this entry.
