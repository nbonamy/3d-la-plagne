# Survey, assets and precision

[Winter coverage](coverage.md) · [Verification](verification.md) · [Map credits and data downloads](../public/la-plagne/credits.html)

La Plagne uses a single metric frame for terrain, trajectories, photos, the guide and the overview. The public data needed to run it is in [public/la-plagne](../public/la-plagne). Raw world archives, rasters, aerial references, plans and operator responses stay under the ignored `.check` directory. The built game fetches no terrain or artwork from outside its origin.

## Ski geometry

- The local projection is WGS 84 azimuthal equidistant centred at **45.505° N, 6.700° E**. Coordinates are metres east and north. Renderer Z is negative north. Projected controls are rounded to decimetres or, for hand-placed features, usually to metres. This is storage precision. Actual piste edges, snow depths, obstacles and station clearances vary by season.
- The [survey](../public/la-plagne/survey.json) retains full feature IDs, contributing OSM IDs, original archive altitudes and projected controls. The December 21, 2026 [OpenSkiMap](https://openskimap.org/) archives contain La Plagne and adjacent areas. [Extraction](../tools/extract.py) includes the surrounding box as well as features assigned to area `f47f7e05cc676b25b6a00f77f0b86a897f03018c`. The wider selection recovers short belts, the second tram and a number of shared pistes. The 123 nearby lift and 820 run features include polygons, other resorts, former equipment and non-Alpine lines.
- **73 lift axes** use [OpenSkiMap lift geometry](https://tiles.openskimap.org/geojson/lifts.geojson). IGN BD TOPO supplies the Indiens belt (`TRANCABL0000002292259258`), Dromadaire tow (`TRANCABL0000000012537693`) and Écureuils tow (`TRANCABL0000002011523826`). The two tow lines agree with the loading buildings and measured lengths more closely than the archived lines. The [winter schedule](coverage.md#lift-services-terminals-and-returns) controls type and service count. Loading and unloading pads occupy the clear snow beside terminals. The shared lift renderer estimates intermediate towers and suspension, except where the trams have a single unsupported span. The simulator transfers the player directly to the exit on boarding. The cabins, seats and belts animate in the scene.
- [OpenSkiMap run geometry](https://tiles.openskimap.org/geojson/runs.geojson) supplies 318 of the 330 selected piste, activity and access lines. The other 12 are marked `approximate`, with a reason and control points in each [sector file](../tools/sectors). The four affected downhill runs are Indiens, Jarsey, the lower continuation of Roc and a short link to the Praconduit queue on Loup Garou. Eight further estimates cover Buffalo Park, Buffalo Kids, Riders Nation and the Belle Plagne, Dromadaire, Leschaux, Aollets and Plagne Villages training lanes. The [sector tables](coverage.md) flag each with ≈. A stadium or snowpark corridor represents the location of that activity. Gates, rails and bumps are game layouts.
- [Station controls](../tools/stations.py) retain real intersections, stage changes and walkable village aprons. Reusing an existing survey point or inserting a shared control creates a graph junction. The three open crossings at Bauches–Malatray and Plantés with Fornelet and Montalbert Haut use both intersecting axes. The Blanchets approach joins Leitchoums at the bend before Arolles. The [compiler](../tools/network.py) assigns one owner to common snow and splits at each branch, station, label change and sector boundary. Access paths are directional. Separate routes through a shared snow front can cross. A geometric intersection alone does not grant a turn through walls, cables or the middle of an installation.
- The playable graph contains **580 nodes, 598 downhill sections, 25 activity sections and 261 unsigned approaches**. Six short downhill runs use a credit distance of 70% of the longest uninterrupted section, rounded down, so a learner can earn the stamp in one pass. Otherwise Snow Sim uses 100 m.
- The game uses typical full groomed widths of 23, 28, 31 and 26 m from green through black, and 17 m on approaches. [Local overrides](../tools/stations.py) narrow the winding tracks on Loup Garou, Les Bois, Bauches, Mont Blanc and Montalbert Haut. On Mont de la Guerre, the transition from a 31 m bowl to a 10 m forest track at survey control `8a9059:50` preserves the return bends. These widths reflect the available clearings and switchbacks visible on IGN aerial imagery. They are estimates for play.

## Checking the lift axes

The [independent cable check](../tools/axes.py) uses the Hausdorff distance between whole lines, allowing reversed orientation. Each of the 70 active IGN axes in the La Plagne area has exactly one game match. The median deviation is 8.7 m including the three lines taken from IGN. Six more services have ski archive geometry and scheduled entries only, namely the five rope tows and the France platter.

The largest axis difference is 63.9 m on Roche de Mio 2. IGN stops on the outward side of the interchange. OpenSkiMap extends inside Col de Forcle to the through station, giving 2,566 m horizontally against the 2,594 m published length. The two sources reverse the numbers on the parallel Vanoise cabins. The game identifies those services by their timetable departure sides. Plateau de Carella and Patinoire have bulletin base heights of 1,929 and 1,937 m respectively. The physical locations on the mountain correspond to about 2,405 and 1,439 m. The game samples the terrain for each queue and exit.

## Snow, map and landmarks

[Terrain generation](../tools/terrain.py) samples [IGN RGE ALTI](https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_RGE-ALTI) at WMTS level 14. Forest density comes from the difference between the [IGN surface model](https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_MNS-CORREL) at level 15 and the bare ground. [BD TOPO](https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_BD-TOPO) supplies settlement footprints, roads, streams, cable transport and named summit locations. IGN aerial images informed visual checks of ski corridors and crossings. No photographic map or operator plan is embedded.

| Layer | Scale and treatment |
| --- | --- |
| Local mountain | 4 m spacing, east −5,888 to 6,144 m, north −6,144 to 6,656 m. 2,375 tiles including additional summit samples. Elevation quantised to 1/32 m after smoothing and grading. |
| Surrounding ridges | 324 tiles at 32 m and 196 at 128 m. Blend the local elevation grid into [Copernicus GLO-30](https://doi.org/10.5270/ESA-c5d3d65) over 650 m. Visibility up to 45.2 km. |
| Villages | 4,150 oriented building envelopes with approximate dimensions. Snow Sim retains 3,858 after allowing space for the ski lanes and handmade sites. Roads and water use 2 m cells in 2,765 occupied tiles. The bobsleigh trough at La Roche uses IGN construction lines. The sled flags beside Colorado follow OSM sections. |
| Panorama | 44 [named peaks](../src/peaks.json) carry their IGN feature ID. The [peak search](../tools/peaks.py) finds the local high point near each label. Nine labels use issued elevations, including the winter map’s La Grande Rochette and Roche de Mio and rounded [Mont Blanc](https://www.geometre-expert.fr/actualite/quand-les-geometres-experts-mesurent-le-toit-de-leurope-lexcellence-collective-au-service-des-territoires/). Distant summit outlines inherit the resolution of their source. |
| Map and ground colour | [Relief shading](../tools/relief.py) produces the 4,096² game texture and illustrated map from the same grids. The [projection](../src/projection.js) faces south, compresses outer slopes and accounts for height. [Map generation](../tools/map.js) draws the actual game lines, lift axes and place labels. Positions on the overview are in ten-thousandths from the upper left. |

[Grading](../tools/grading.py) smooths station aprons and summer road cuts with feathered strips. In particular, the terrain model samples rock up to 43 m above the line inside the **Equalizer tunnel**. Its snow floor falls from 2,313 to 2,309 m over 140 m, under a separate lit vault. The [Fun Slope](https://en.la-plagne.com/discover/ski-area/fun-slope) spiral retains the full turn. Snow Sim uses one surface height at a given position. The two passes cross at snow level with no navigation shortcut. The short striped tunnel and snail stand 30 m beyond the crossing on the straight exit. Both structures have clearance checks in each direction.

The [local models](../src/models.js) use original geometry. They include the Paquebot arcade, Plagne Centre residences, village churches, Live 3000 platforms, the two Vanoise galleries, [Buffalo Park](https://www.la-plagne.com/decouvrir-la-plagne/domaine-skiable/les-experiences/buffalo-park) and the [ski photo sculptures](https://www.la-plagne.com/sites/default/files/brochures/pdf/MAGAZINE%20DESTINATION%20LA%20PLAGNE%20-%20Moyenne%20DEF.pdf#page=12). Positions, silhouettes and colours are interpretations. The [La Bergerie](https://www.la-plagne.com/savourez-une-multitude-d-activites/sortir-a-la-plagne/restaurants/la-bergerie) terrace is at 6.689494° E, 45.502271° N on the Mira spur. Its six choices draw on the [restaurant menu](https://www.chaletdaltitudelabergerie.fr/lerestaurant). The welcome and race posters, trees and food art are [original generated assets](artwork.md).

[Stade Jean-Luc Crétier](../src/stadium.js) uses the same measured axis as Explore. The game smooths it over ±42 m, samples every four metres and sets the timing arch before the lower apron. The projected race covers 956 m from 2,334 to 1,995 m with 116 m of runout. The [FFS race sheet](https://resultats.ffs.fr/2026/ALP-FRA5634-2026.pdf) describes a 1,160 m competition course from 2,345 to 1,995 m. Snow Sim’s 17 race gates, five freestyle ramps and 15 Explore gates are original setups on this hillside.

The [Belle Plagne slalom and practice layouts](../src/slalom.js) use distances along each training lane and signed offsets to the inside pole. Each opening extends seven metres towards the piste shoulder. The Belle Plagne course starts with a right turn at 42 m. It has 22 gates at intervals of 21–31 m and a finish at 577 m, above the merge with the village run. The three sections at Montalbert form one continuous course. All gate placements are game designs.

## Sources and redistribution

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenSkiMap. The adapted ski database is offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The in-game [credits](../public/la-plagne/credits.html) link to the editable survey, catalogue, overview, shared junctions and sector routes and scenery.
- © IGN France, RGE ALTI, MNS and BD TOPO, accessed 29–30 December 2026 via the [Géoplateforme](https://cartes.gouv.fr/decouvrir/rechercher-une-donnee/), [Licence Ouverte 2.0](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0). The data has been reprojected, filtered, sampled and adapted for play.
- The skyline uses modified WorldDEM-30 data under the [Copernicus DEM licence](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf). Retain the full producer attribution and liability notice in [credits](../public/la-plagne/credits.html) with the terrain.
- [Inter](../public/la-plagne/licenses/inter.txt) and [Barlow Condensed](../public/la-plagne/licenses/barlow-condensed.txt) use the SIL Open Font License. [Three.js](../public/la-plagne/licenses/three.txt) uses the MIT licence. The operator’s documents provide factual references. No piste-map artwork, restaurant photographs, resort logos, original posters, recordings or sibling game assets are bundled.

## Reproduce the checks

Use the repository root. The game and browser tests need only the npm dependencies and the supplied data. Python 3.12 and the packages below support the optional geospatial pipeline. A live bulletin check reports opening changes independently and fails on a roster change.

```sh
uv venv --python 3.12 .check/venv
source .check/venv/bin/activate
uv pip install --python .check/venv/bin/python -r tools/requirements.txt
python tools/network.py --check
python tools/inventory.py --live
python tools/boundary.py
node tools/map.js --check
node tools/coverage.js --check
```

For the PDF checks put the two [winter plans](coverage.md#names-variants-and-plan-labels) and [service timetable](coverage.md#lift-services-terminals-and-returns) under `.check/source/` as `plan.pdf`, `paradiski.pdf` and `times.pdf`. The 2026–27 files have SHA-256 prefixes `9c29a3ab25b2`, `92e785f037e7` and `d540deb6c3fa` respectively. Run `python tools/plan.py` and `python tools/timetable.py`. To compare a saved pair of bulletin responses, name them `statics.json` and `dynamics.json` and run `python tools/inventory.py`. Use `--record` only when deliberately replacing the winter snapshot after reviewing any changes.

## Rebuild the mountain

The following full refresh reads the neighbouring global gzip archives without writing there. The optional [source readers](../tools/geo.py) cache IGN and Copernicus data locally. Refreshed public data can change IDs or shape. Review the [sector assignments](../tools/sectors) before replacing the frozen geometry.

```sh
python tools/extract.py ../3d-les-arcs/.check/tour
python tools/network.py --refresh --check
python tools/archive.py
python tools/axes.py
python tools/sliding.py --check
```

To regenerate the derived runtime files with the reviewed inputs, run the following in order. With only local geometry edits, `python tools/network.py` uses the included survey and avoids fetching any GIS data. `npm run map` updates the launch choices, badges, photo anchors, map and Crétier course.

```sh
python tools/network.py --refresh
python tools/sliding.py
python tools/peaks.py
python tools/terrain.py
python tools/valley.py
python tools/relief.py
npm run map
python tools/competition.py
npm run coverage
npm test
npm run build
```
