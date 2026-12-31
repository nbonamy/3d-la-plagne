# Riding La Plagne

[Play locally](http://127.0.0.1:4194/) · [Winter inventory](coverage.md) · [Data and precision](survey.md) · [Recorded results](evidence/summary.json)

The tested build is `e87d4674f21b7eb89091`. Both skis and snowboard reached **139 downhill pistes, 17 additional ski lines, 76 lifts, all 89 boarding points and all 39 junctions between sectors**. The [section log](evidence/sections.tsv) covers every branch and unsigned link. The [boarding log](evidence/stops.tsv) lists both directions where available.

![La Plagne start map with all seven connected sectors](evidence/map.webp)

## Four continuous outings

Each outing starts and finishes at the same lift exit. The only transfers during the circuit are ordinary boardings. The [leg log](evidence/rides.tsv) records the prompts, actual labels encountered, heights after unloading, visits to junctions and photos. The table uses the game’s continuous distance counter. It includes the short glide while selecting each destination, before individual leg timing starts. Lift transfers add no distance.

| Outing | Boardings | Skis | Snowboard | What to look for |
| --- | ---: | ---: | ---: | --- |
| [Grande Rochette photo circuit](photos.md) | 20 | 38.34 km | 38.34 km | All nine photo landmarks, a selfie, both Vanoise cabins and the Colosses sprint |
| [Glacier circuit](../tests/browser/connections.js) | 29 | 50.95 km | 50.92 km | Dérochoir, Inversens, La Roche, the Télémétro and the two Roche de Mio stages |
| [Four guide searches](../tests/browser/guide.js) | 16 | 32.83 km | 32.80 km | Plan Peisey → Champagny → Montalbert → Live 3000 → Plan Peisey |
| [Complete ski day](../tests/browser/day.js) | 188 | 242.98 km | 242.92 km | Every named run, activity line, boarding point and connecting junction in one outing |

**The complete day** starts on Grande Rochette with an empty Passport. Each ride collected all 139 stars and seven hideouts on the way round. At the end, the guide showed [156/156 pistes](evidence/all-pistes.webp) and [76/76 lifts](evidence/all-lifts.webp) before any import or restart. The guide counts all 17 ski activities alongside the downhill runs. Each return to a lift uses the current exit as its starting point. The [route planner](../tests/audit.js) picks the nearest outstanding goal and works out the transfers back to Funiplagne.

**Follow the guide circuit.** Start at [Vanoise Express](http://127.0.0.1:4194/?start=vanoise-express). Use **L**, search for Champagny and choose Route. [The itinerary](evidence/guide.webp) lists six changes before Champagny. Cross the apron and take the return tram, then Montchavin, Pierres Blanches, Plan Leschaux, Salla and Blanchets. Set Montalbert, then Glaciers 2, then Vanoise Express · Montchavin. The last leg runs for over 10 km via [Dérochoir](evidence/derochoir.webp) and Bauches without another lift. Both clients kept the route pinned across transfers and removed each destination on arrival.

The first two circuits together pass through [all 39 connecting junctions](evidence/junctions.tsv) on each ride. The test samples the rider within 9 m of each junction, allowing 16 m at a final boarding area. Sector changes preserve the rider's motion. An additional descent to Bauches on the glacier circuit took the same outing to 10,321 vertical metres on skis and 10,319 on the board.

## The seven sectors on screen

| Sector | View from the game |
| --- | --- |
| Plagne Centre | [Mira below Grande Rochette](evidence/centre.webp) and the [Indiens practice belt](evidence/indiens.webp) |
| Bellecôte and Belle Plagne | [Equalizer tunnel](evidence/bellecote.webp) and the [Fun Slope spiral exit](evidence/spiral.webp) |
| Aime and 1800 | [Paquebot from Pavane](evidence/paquebot.webp) and [the Télémétro arcade](evidence/arcade.webp) |
| Live 3000 | [Summit platforms](evidence/live.webp) and [Combe](evidence/glacier.webp) |
| Champagny | [Les Bois](evidence/champagny.webp) and [the return from Éterlou](evidence/eterlou.webp) |
| Montchavin and Les Coches | [Vanoise Express gallery](evidence/montchavin.webp) and [the valley return](evidence/coches.webp) |
| Montalbert and La Roche | [Pravendue in the forest](evidence/montalbert.webp) |

At Plan Peisey the game ends at the far terminal and its snow apron. The return has a separate sign, departure and Passport ID. See [the boundary survey](coverage.md#vanoise-express-and-the-les-arcs-boundary). In the Fun Slope spiral both visits to the crossing share one snow height. The guide keeps the two passes separate. The [snail tunnel](evidence/under-spiral.webp) is 30 m along the exit. Both riders passed eight checkpoints in order and returned to the crossing after 6.2 seconds.

## Checking every line

- [The sweep](../tests/browser/sweep.js) takes 190 independent outings per ride, including the 139 star routes. It selects a starting lift on the map, follows real inputs to the next boarding, checks the name, grade and lift prompt, boards and tests the landing. Both rides collected 139 stars, 19 black piste stamps, all seven hideouts and the complete lift list. An independent [map test](../tests/browser/inventory.js) searches all 76 starts, selects every lift and all 156 named ski lines, and confirms that map jumps alone earn no visits.
- [Branch checks](../tests/browser/branches.js) take the lines the sweep did not record, with 196 additional descents on skis and 194 on the board. Coverage comes from Snow Sim’s actual assignment as the rider moves. [All 884 sections](evidence/sections.tsv) have a ski and a snowboard observation. Match `S000` and `B000` to the zero-based sweep and branch records in the [descent log](evidence/checks.tsv). A leading `~` identifies a reverse boarding. The [beginner routes](beginners.md) also visit all eleven starter lifts in seven outings with 46 green, blue or unsigned transfers on each ride.
- The [controlled descents](../tests/day.test.js) check all nine marked sections narrower than 20 m. With a target speed of 12 m/s, both rides stayed on the snow with no stumble. At 100 ms samples the closest the rider came to a shoulder was 3.24 m on skis and 3.11 m on the board. The browser logs measure steering error relative to a target line. Faster jumps and collection runs can leave the groomed strip.
- All 131 incoming ski lanes have a boarding test at target speeds of 12 and 20 m/s on each ride. The [Crozats approach](../tests/browser/queue.js) also tests the 11 m turn off Carroley in Chromium. A short tap of ↑ requests a jump. Releasing tuck early lets the rider coast into the queue. Both rides slowed from about 71 km/h to under 6 km/h with no takeoff or stumble in the final 55 m.
- [Geometry checks](../tests/scenery.test.js) sample the centrelines at intervals of at most 1 m. They compare the skier’s clearance against the local models, filtered village buildings, lift structures, belts, nets and marker meshes. The envelope is 3.2 m wide at buildings and lift structures, 4 m at piste markers and 1.3 m at slalom gates. Of 11,110 candidate pole positions, the renderer uses 10,246. It places 1,356 discs, including 170 on the right where the left shoulder is blocked. All 156 lines have piste discs. Loading signs have clear lines of sight past terrain and structures from the 131 incoming ski lanes and four direct transfers. Camera rays check both directions through both tunnels. The [separate network tests](../tests/topology.test.js) check crossings and return paths.

## Devices and controls

The recordings use Chromium 160.0.8195.19 and WebKit 27.2. The [layout log](evidence/layouts.tsv) covers all 16 combinations of browser, HDR or Basic, skis or snowboard and desktop or phone. The phone checks use Playwright emulation with 2× pixel density. Chromium uses held touch drags. WebKit uses real taps and a held mouse pointer for continuous steering. These checks cover browser layouts and controls, without testing physical devices.

- The [start map](evidence/phone.webp) was checked at 393 × 852 and 568 × 320, with desktop and tablet widths from 760 to 1,920 px. At 1,024 px and above all 15 place labels fit. Smaller views prioritise the village labels that fit without covering controls or one another. Zoom and search remain available.
- [Phone loops](../tests/browser/phone.js) begin in portrait and return in landscape at 844 × 390. They cover Aiglon and Éterlou, [Belle Plagne](evidence/belle-plagne.webp) and [Ourson](evidence/ourson.webp), and Les Coches and Montchavin. The Peisey tests cross the apron and tap to board. Compare the WebKit sign in [HDR](evidence/peisey.webp) and [Basic](evidence/peisey-basic.webp) at 11 m.
- The [peak viewer](evidence/lookout.webp) displayed all 44 named summits across the test starts. Only unobscured, clickable labels count. Selecting Mont Blanc and using **F** saves a scenic photo and downloads a JPEG. [Snow at night](evidence/storm.webp) hides the distant labels.
- [Indiens](../tests/browser/lesson.js) uses the normal animation clock for a beginner run, boarding, pause, resume and a page reload with the Passport intact. Longer routes use Playwright’s clock to deliver repeatable controls. [The harness](../tests/browser/session.js) observes the rider and day log, takes screenshots and reads saves. The game performs the movement, gate scoring, boardings and progress writes.
- All browser traffic stays on loopback. The harness stubs analytics, blocks external origins and intercepts game service requests. The [multiplayer tests](../tests/browser/party.js) use two tabs on a SharedWorker and a local-only relay between Chromium and WebKit. Both peers see the separation and reunion on the Montalbert shuttle and the Golf marker after the high-numbered Roche transfer.

## Slalom in Explore

Open **L → Teleport → Pistes → Stade de Belle Plagne** to practise from the top. Aim [right through the first blue gate](evidence/belle-slalom.webp), then left through the red. Clear all 22 and [cross the finish](evidence/slalom-award.webp) in one descent. After a miss, **B → Check gates** shows the order of the turns.

For laps without teleporting, choose a start below and use **L → Pistes** to set a route to the stadium.

- **[Blanchets](http://127.0.0.1:4194/?start=blanchets) · 2.8 km.** Turn left onto the link to Belle Plagne. The gates at Stade de Belle Plagne are 21–31 m apart. After the finish, pass the carpet and continue down Belle Plagne to the Blanchets chair.
- **[Bécoin](http://127.0.0.1:4194/?start=becoin) · 1.1 km.** Follow Pavane into Stade Jean-Luc Crétier. Its 15 gates are 52–67 m apart, leaving room for longer turns. The finish brings you back to Bécoin.

The [browser checks](../tests/browser/slalom.js) deliberately miss gate six. The Passport shows [Best 21/22](evidence/slalom-best.webp). A full run from Quillis earns the badge and returns to the Belle Plagne carpet. The [Crétier challenge](evidence/stadium.webp) and Belle Plagne have [separate scores](evidence/slalom-cards.webp). Each of the four [phone runs](evidence/slalom-phone.webp) earned Belle Plagne with Crétier still at zero.

The [slalom log](evidence/slalom.tsv) records the distance in metres to the nearer pole as the rider crosses each gate. A negative margin indicates a miss. On skis and snowboard the rider crossed all **141 gates and ten finishes** from the lift approaches. The [simulation checks](../tests/slalom.test.js) also followed the centre of each lane. That line misses every gate. Missing the finish or combining two incomplete runs never earns a badge. The [clearance test](../tests/scenery.test.js) checks a 1.3 m wide rider against the poles, nets, buildings and lift structures at every physics step through the turns.

| Stadium | Gates | Passport |
| --- | ---: | --- |
| Belle Plagne | 22 | Stade de Belle Plagne |
| Jean-Luc Crétier | 15 | Stade Jean-Luc Crétier |
| Chevrette | 4 | Practice |
| Plagne Villages | 4 | Practice |
| Dromadaire | 8 | Practice |
| Aollets | 14 | Practice |
| Montalbert | 16 | Practice |
| Leschaux | 18 | Practice |
| Champagny | 20 | Practice |
| La Buffette | 20 | Practice |

## Passport, activities and photos

- Both riders rode the rollers at [Riders Nation](evidence/riders-nation.webp), climbed from [Carella to Roche de Mio](evidence/hike.webp), returned via the black Mio piste, landed all 42 side hits and earned 5 km in powder. The terrace test orders each of six dishes at [La Bergerie](evidence/bergerie.webp) and skis back out.
- Each [Crétier race](evidence/race.webp) cleared 17 gates without penalty. [Freestyle](evidence/freestyle.webp) covered five ramps. Freeride, Race and Freestyle saved a result and reloaded a playable ghost on both rides.
- The [photo circuit](../tests/browser/circuit.js) ran on Chromium HDR skis, Chromium Basic snowboard and WebKit HDR snowboard. Each export restored ten photos with byte-identical originals and thumbnails to a fresh profile. The [photo log](evidence/photos.tsv) records the digests. The import page rejected a Les Arcs namespace and recognised duplicate imports.
- The [complete Passport](evidence/passport.webp) combines six unedited backups through the normal importer. All 39 badges are earned and the [album](evidence/album.webp) opens with 16 photos in this run. The count varies with the number of attempts to photograph a passing guest. The [check](../tests/browser/stamps.js) compares the exported result with the union of the recorded games.

## Reproduce

To check the included evidence with Node.js alone, run `node --test tests/inventory.test.js tests/recordings.test.js`. This joins the winter IDs and game files to the recorded section and boarding references. It checks every name in the two continuous day logs, the sequence of transfers, the slalom scores and gate margins, all 16 browser combinations and the saved image digests. It needs no local captures or installed packages.

Use the local sibling packages described in the [quick start](../README.md). The browser runner starts a temporary Vite preview on 127.0.0.1 and [compares each file](../tests/fingerprint.js) to the build. The same check on port 4194 matched all 66 files, including both index pages. No live server credentials are needed. Install the two Playwright engines once. The capture step uses the WebP command-line encoder `cwebp`.

```sh
npm ci
npx playwright install chromium webkit
npm test
npm run build
npm run test:browser
npm run evidence
npm run evidence -- --check
```

For a shorter check run `npm run test:browser -- lesson-chromium lesson-webkit village-webkit-hdr`. Use `npm run test:browser -- --list` for all named jobs. The full run includes 71 local tests and 44 browser jobs producing 48 records. Allow several hours for every route. The runner keeps PNGs, original backups and detailed JSON records under the ignored `.check/evidence/` directory. The `stamps` job needs the six earlier exports from the same build.

These results use Node.js 26.12.1, npm 11.20.0, Vite 8.4.6 and Playwright 1.66.0. The [evidence reducer](../tools/evidence.js) rejects missing, failed or mismatched recordings. Its build ID is the first 20 hexadecimal digits of SHA-256 over every sorted relative path and file in `dist/`, each followed by a zero byte. The [summary](evidence/summary.json) also fingerprints the two local npm packages using the same method. The [capture list](evidence/captures.tsv) records the source PNG and full-resolution WebP digests. Recheck the [source inventory and geospatial inputs](survey.md#reproduce-the-checks) separately.
