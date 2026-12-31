# Winter 2026–27 coverage

**139 downhill pistes, 76 scheduled lift services, 17 additional ski activities.** The seven sectors share 39 junctions. The named runs, parks, stadiums, village approaches and lift queues form a single directed network. Each sector below lists the official ID, both names where they differ, the winter status, source geometry, length and in-game elevation.

| Sector and inventory | Green | Blue | Red | Black | Downhill | Ski activities | Lift rows | Services |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Plagne Centre, Villages and Soleil](sectors/centre.md) | 2 | 17 | 2 | 2 | 23 | 5 | 14 | 14 |
| [Plagne Bellecôte and Belle Plagne](sectors/bellecote.md) | 2 | 15 | 3 | 2 | 22 | 2 | 15 | 15 |
| [Plagne Aime 2000 and 1800](sectors/aime.md) | 2 | 10 | 7 | 6 | 25 | 3 | 9 | 9 |
| [Live 3000](sectors/live.md) | 0 | 1 | 2 | 3 | 6 | 0 | 4 | 3 |
| [Champagny-en-Vanoise](sectors/champagny.md) | 1 | 11 | 6 | 2 | 20 | 2 | 7 | 7 |
| [Montchavin and Les Coches](sectors/montchavin.md) | 0 | 15 | 5 | 4 | 24 | 4 | 20 | 20 |
| [Plagne Montalbert and La Roche](sectors/montalbert.md) | 2 | 9 | 8 | 0 | 19 | 1 | 8 | 8 |
| **Total** | **9** | **78** | **33** | **19** | **139** | **17** | **77** | **76** |

## How to read the totals

The [resort openings bulletin](https://ouvertures.la-plagne.com/) supplies the individual winter IDs. The [static roster](https://ouvertures.la-plagne.com/datas_statics.json) and [operating feed](https://ouvertures.la-plagne.com/datas_dynamics.json) match ID for ID across all seven Alpine sectors. The [factual snapshot](../tools/winter.tsv) records the check at 08:52 UTC on 30 December 2026. Every piste and lift was in service for the season. At that moment 109 pistes were open and 30 closed. Of the 77 lift rows, 67 were open, nine closed and Coches stopped. The simulation makes the full winter roster available at once.

A second reading at **11:15 UTC** matched all 236 IDs, names, types, grades, lengths, elevations and seasonal flags. Thirteen statuses had changed. Combe, Frête and Lanche Ronde opened, bringing the piste count to 112 open and 27 closed. Chalet de Bellecôte, both directions of Glaciers 1, Glaciers 2 and Coches opened. The Boulevard chair closed and Carella stopped, leaving 70 lift rows open, six closed and one stopped. Colorado Luge and both pedestrian attractions at Live 3000 opened. The sector tables retain the first reading. Run `python tools/inventory.py --live` to check the latest bulletin.

The [operator overview](https://www.skipass-laplagne.com/fr/domaine-skiable) advertises 143 runs, with 35 red and 21 black. The [tourist office](https://www.la-plagne.com/decouvrir-la-plagne/domaine-skiable/plan-des-pistes) gives 139, including 52 red and black. The latter matches every named downhill entry exactly. The four extra runs in the larger total have no additional names or IDs on the detailed winter lists or either plan. Passport uses the 139 identifiable runs. The 17 activity corridors appear separately in the map and guide, with game colours for entries the bulletin leaves yellow or unclassified.

The other three entries bring the audit to **236 distinct IDs**. Colorado Luge is a sled course beside the Colorado lift. Découverte 3000 and Les Creux de la Foudre are pedestrian attractions at [Live 3000](https://www.skipass-laplagne.com/fr/live-3000). Their local scenery represents them without treating them as ski pistes. The 17 ski activities comprise ten stadiums, two boardercrosses, one snowpark and four fun areas. The seasonal stadiums at Villages, Aollets, Chevrette, Dromadaire and Leschaux remain skiable during the simulated season. The official bulletin marked those five outside their event period. Separate Nordic, touring, walking and snowshoe circuits sit outside the Alpine game.

## Lift services, terminals and returns

The [operator’s 2026–27 timetable](https://assets.ctfassets.net/4a1jxa5u6hbl/2kBeGTXPffLTHzmpZAjCyt/280fa22471f2ed9a48095bfa3b5959e0/Horaires_RM_-_Web_h26-27_vdef.pdf) matches all 76 services by name and type. They comprise 19 detachable chairs, ten fixed chairs, 22 platter lifts, five ropes, five carpet services, eleven gondolas, one funitel and three trams. Some names serve two installations. The game separates the Belle Plagne carpet and gondola, and the Montalbert tow and gondola.

- **Glaciers 1** has two bulletin rows (12837 and 12864) and a single line on the timetable. Outbound travel from Roche de Mio **descends** to the Col de la Chiaupe. Take Glaciers 2 to the summit or Glaciers 1 back towards Roche de Mio. Each stage has its own lift credit. Aérolive uses the summit installation.
- **Roche de Mio** has two current stages meeting at Col de Forcle. The old route via Belle Plagne belongs to a different configuration. Today Belle Plagne has a separate village gondola. See the [operator’s projects](https://www.skipass-laplagne.com/fr/projets).
- **89 boarding points** include 13 reverse departures. The game lets the player use the village shuttles Télébus, Télémétro, Belle Plagne, Coches and Télébuffette both ways. It also provides returns on the two Glaciers and two Roche de Mio stages, Funiplagne, Champagny, Montalbert and Lac Noir. These include passenger descents as game transfers. The timetable footnotes and [pedestrian lift list](https://www.skipass-laplagne.com/fr/tarifs-pietons) inform those choices. Other chairs and surface lifts run one way.
- **Indiens** is belt 74 between Funiplagne and Colorado on the [Plagne Centre village plan](https://www.la-plagne.com/sites/default/files/brochures/pdf/1048%20PLAN%20Centre%202026-BAT4.pdf). IGN identifies its two terminals. **Ange** has two strips in one service. The second belt appears beside the first. Small additional fenced school belts are scenery. The municipal [equipment tables, pp. 203–206](https://www.laplagne-tarentaise.fr/wp-content/uploads/2025/07/deliberations-du-Comite-syndical-du-15-07-2025.pdf#page=203) also mention Raffort. It has no current public timetable entry, bulletin row or plan service.

### Vanoise Express and the Les Arcs boundary

The [Vanoise Express](https://en.la-plagne.com/discover/ski-area/original-experiences/vertigo-experience) consists of two independent double-deck shuttles across the Ponturin, without an intermediate pylon. The timetable distinguishes the Les Coches and Peisey departures. The two surveyed axes are 7–11 m apart. One boards on the Montchavin side (3706), the other at Plan Peisey (10221). Each has its own stop, direction, animated cabin, map entry and Passport credit. Cross the snow apron at Plan Peisey to make the return journey.

[Boundary check](../tools/boundary.py) projects the neighbouring Les Arcs game’s Télévillage arrival and Peisey chair departure through WGS84 into La Plagne metres. The arrival apron here is 9.3 m and 43.0 m respectively from those stations. The return queue is 45.7 m and 62.2 m away. Les Arcs has no duplicate tram service. La Plagne ends at the eastern terminal. There is no game or save switch on the crossing.

## Names, variants and plan labels

The [La Plagne plan](https://www.la-plagne.com/sites/default/files/brochures/pdf/PlanPistesLaPlagne2026_2.pdf) and [Paradiski plan](https://www.la-plagne.com/sites/default/files/brochures/pdf/PlanPistesParadiski2026.pdf) come from the [winter brochures](https://www.la-plagne.com/decouvrir-la-plagne/telechargez-nos-brochures). Both PDFs date from October 2026. The [label check](../tools/plan.py) reads the full La Plagne name layers and the corresponding half of Paradiski, joining letters split along curves. All complete names reconcile. The Champagny inset clips three duplicate fragments also present in full on the main drawing.

| Printed text layer | Piste and activity labels | Distinct names | Lift labels | Distinct names |
| --- | ---: | ---: | ---: | ---: |
| La Plagne | 135 | 120 | 70 | 65 |
| La Plagne side of Paradiski | 109 | 100 | 58 | 56 |

A plan can show one name for two bulletin sections. Mira, Edmond Blanchoz and Fornelet have separate Bas entries. Levasset, Trieuse and Montalbert have Haut and Bas. Both sections earn credit separately. The printed forms Croes, Murs, Carolley, Bouquetin, Stade JL Crétier and Luge Park correspond to Les Croes, Les Murs, Carroley, Bouquetins, Stade Jean-Luc Crétier and Colorado Luge. Borseliers 3 means Borseliers III, Sauget means Petit Sauget and the Télécorde near Carella denotes Plateau de Carella.

**18 downhill names and eight services** have no separate name in the extracted text. The roster keeps them, including short ski-school pistes. Graphic symbols, logos and individual beginner maps are additional visual checks.

| Area | Downhill names outside the text layer | Lift names outside the text layer |
| --- | --- | --- |
| Centre | Indiens, Biquet, Boulevard | France, Solu |
| Bellecôte | Ourson, Quillis, Belle Plagne Débutant | Ourson |
| Aime | École Aime 2000, Loup Garou, Praconduit | Aime La Plagne, Praconduit |
| Champagny | Bergerie | — |
| Montchavin | Bijolin, Plan Bois, Retour Lac Noir, Salla, Dos Rond | Patinoire, Petits Loups, Sucette de Montchavin |
| Montalbert | École Montalbert, Mur des Adrets, Prajourdan | — |

The [CoolSki village diagrams](https://www.la-plagne.com/savourez-une-multitude-d-activites/du-ski-aux-multiples-facettes/tout-pour-debuter-le-ski) and [beginner pass](https://www.skipass-laplagne.com/fr/debutant) locate the learner areas. Some diagrams predate the current lifts. Seven [easy itineraries](beginners.md) cover the eleven village starters on green, blue and unmarked approaches.

### Choices where linework differs from the current signs

The [sector source files](../tools/sectors) give the exact line IDs and inclusive point ranges. The bulletin determines the display name and grade. The plan and local survey determine which branch to use.

| Area | Treatment |
| --- | --- |
| Centre | The western Mira branch carries Les Croes. Puy du Fou ends at the practice area. Indiens runs beside its covered belt. |
| Bellecôte | Separate Blanchets, Leitchoums and Trieuse Bas on the shared approach. Keep the easy Blanchets alternative and separate the Belle Plagne learner run. |
| Aime | Émile Allais includes its variant. Mont St Sauveur takes the lower branch of Gavotte. Cornegidouille is the surveyed Sapins line and SuperSlalom supplies Slalom Yuge. |
| Champagny | Retain the high and low Rossa route and assign the lower return variant to Tétras. Bergerie and Aiglon share an approach. Roc continues towards Levasset below Tome. |
| Montchavin | La Jaccotaz supplies Mouflon, a Myrtilles arm supplies Retour Lac Noir and the Plan Leschaux cross is Boarder Cross Riders Nation. |
| Montalbert | Bois Crozelin becomes Bois Croizelin. Shared snow at the Pralioud switchback belongs to Montalbert Haut once. Jarsey joins Maignonne and Fornelet. |

## Cross-check against OpenSkiMap

The [archive audit](../tools/archive.py) checks every feature tagged to La Plagne in the December extract, including the ones outside the public service list. Ski area tags alone miss some current equipment.

- **75 assigned lift lines.** The game uses 69 directly. IGN supplies more accurate axes for Dromadaire and Écureuils. The Jardin d’Enfants and Oxygène belts are school scenery. [Manège Club Med](https://www.openstreetmap.org/way/232155745) and [Raffort](https://www.openstreetmap.org/way/223966482) have no current public service in the bulletin, timetable or plans. Four further lines in the surrounding area supply Ange, Aime-la-Plagne, Petits Loups and the second Vanoise Express. IGN also supplies Indiens. Together these make the 76 scheduled services.
- **283 assigned run lines.** The network uses 244 of these and 74 additional nearby lines. The 39 other records consist of four freeride traces with no named winter piste, five sled sections, one Nordic route, three short connecting fragments and 26 overlaps or approaches. Of the latter, 24 measure under 72 m. One traces existing snow below Cornegidouille and one curves around the Bellecôte meeting area. Access there follows the forecourt between the actual boarding points. The approach check samples every five metres or less.
- **61 assigned polygons.** These describe surface areas, including two marked for sleds. They also clarify alternative names. The [Dahu ESF event](https://www.la-plagne.com/savourez-une-multitude-d-activites/du-ski-aux-multiples-facettes/ski-alpin/stade-du-dahu-fleche-open) gives a finish hut at 45.503279° N, 6.706231° E. That point lies inside the Belle Plagne stadium polygon `19664f`, 371 m from the separate polygon labelled Dahu. The game places the activity in the former under bulletin ID 12070. The Borseliers slalom area corresponds to Stade de Champagny. The line through the Dolines area remains an unsigned link.

## Comparing distances

The operator advertises 225 km. Summing the downhill lengths in the bulletin gives 173,091 m, with ten zero lengths and some measurements covering more than one section. For example, Edmond Blanchoz Bas carries a 2,976 m value. The separate boardercross at Riders Nation is listed at 37,000 m, far beyond its actual corridor. The game measures its own horizontal centrelines, including forks and recording common sections only once. The result is **177,316 m of named downhill, 10,215 m of ski activities, 20,972 m of access lines and 66,416 m of lift axes**. The distances actually travelled depend on turns. None of the totals is used to stretch a route.

[Survey precision and licensing](survey.md) · [Playable route checks and captures](verification.md)
