# La Plagne

Ski or snowboard from Live 3000 to the valley villages, cross the Ponturin twice on the Vanoise Express and bring back nine landmark photos. The seven sectors share one mountain, one map and one Passport.

## Play locally

Use a current Node.js with npm and keep `3d-snow-sim` and `3d-engine-snow` next to this folder. Both local packages supply the shared panorama and lift support. Run `npm ci` again after changing either sibling.

```sh
npm ci
npm run build
npm run preview
```

Open [La Plagne](http://127.0.0.1:4194/) or [Basic mode](http://127.0.0.1:4194/?basic). Pick a lift on the map, or start at Grande Rochette and follow Mira into Plagne Centre. For a first easy loop try [Indiens](http://127.0.0.1:4194/?start=indiens). For a longer outing try [Glaciers 2](http://127.0.0.1:4194/?start=glaciers-2) and take Dérochoir down to Bauches.

Steer with ← and → and brake with ↓. Tap ↑ or Space to jump, or hold either key to tuck. Release early and coast into the boarding area to slow down. **L** opens the guide, **E** takes the indicated lift or local activity, **V** identifies summits, **F** takes photos and **B** opens your Passport. Race, Freestyle and Freeride start at Stade Jean-Luc Crétier.

On a phone, drag sideways to steer and down to brake. Tap **Jump** to hop or hold it to tuck. The skier slows automatically at a lift. To pass a queue on your way to another one, stay in a gentle turn or keep tucking.

For the **Stade de Belle Plagne** badge, open **L → Teleport → Pistes → Stade de Belle Plagne** in Explore. Start on the right, alternate between blue and red gates and cross the finish after all 22 in one descent. Try 35–45 km/h through the tighter combinations. **B → Check gates** shows the turns. See [the two slalom laps and eight practice courses](docs/verification.md#slalom-in-explore).

Try [seven green and blue outings](docs/beginners.md) to collect the eleven village lifts for **Little turns**. The [nine-photo circuit](docs/photos.md) visits every sector and returns to Grande Rochette.

[Back up progress and photos](http://127.0.0.1:4194/passport/) before switching browsers or ports. Saves use the `la-plagne` namespace. The Vanoise Express takes you to the Plan Peisey terminal and back. Skiing Les Arcs belongs to its separate game.

## Verification and sources

- [Winter inventory and map reconciliation](docs/coverage.md) links every piste, lift and ski activity to its sector, source and status.
- [Browser evidence and reproducible checks](docs/verification.md) covers the connected tours, beginner routes, lift returns, photos and challenges. Run `npm test` for the local simulation checks.
- [Survey and data build](docs/survey.md), [artwork](docs/artwork.md) and [credits](public/la-plagne/credits.html) describe the assets, precision and licences. The winter network stays open in the game. Use the [operator’s bulletin](https://ouvertures.la-plagne.com/) for real-world conditions.
