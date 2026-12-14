# Tideledger — 6 Waters, 36 Fish, 14 Lures, 9 Quests, a Market That Remembers

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/lolsjjj/makefun-tideledger-fishing-20261214/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/lolsjjj/makefun-tideledger-fishing-20261214/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game about a ledger, a cooler, and a market with a long memory.
Every number in the title is real and playable:

- **6 waters** — Dawn Pier, Reed Marsh, Coral Shallows, Misty Lake, Ember Springs,
  Midnight Abyss. Each has its own palette, decor, fish pool and unlock price.
- **36 fish** — six species per water, five rarity tiers (Common to Legendary),
  individual weights, prices and fight strength, from the 0.1 kg Reed Minnow to the
  26 kg Tideledger Leviathan.
- **14 lures** — from Bread Crumb to the Tide Pearl; each shifts bite speed and
  the rarity odds, and each is bought and equipped at the market.
- **9 quests** — First Five, Something Shiny, Market Day, Wanderer, Heavy Cooler,
  The Big One, Market Regular, Three Dawns, Living Legend. They pay out the moment
  they complete.
- **A market that remembers** — selling many of one species floods the market and
  drops its price; resting a species lets it recover, and every dawn the market
  craves one species at +55%. The day log and cooler panel always show what the
  day was worth.
- **4 upgrade tracks × 5 levels** — Rod (reel power), Line (tension limit),
  Cooler (catch slots), Waders (bite speed and hook window).

## How to play

- **Hold SPACE / mouse** to charge the cast, **release** to throw. Farther casts
  find rarer fish. Each cast moves the day clock (06:00–20:00).
- Watch the shadow circle the bobber; when the **!** flashes, **press** to hook.
- **Hold** to reel; when the fish surges red, **let go** or the line snaps.
- **1–6** change waters (locked ones can be bought), **L** swaps owned lures,
  **B** opens the market to sell the cooler, buy lures and upgrades, **M** mutes.
- At 20:00 the ledger closes: sell the day's catch and start the next dawn.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are deterministic renders: `?shot=cover|cast|shop|dayend&seed=1`
(see `shots.json`). Original code and art; canvas-drawn fish, pier, waters and UI.
MIT licensed.
