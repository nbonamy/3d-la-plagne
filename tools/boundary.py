"""Reproject the separate Les Arcs game onto our apron at Plan Peisey."""
import json
from math import dist
from pathlib import Path
from pyproj import Transformer


def read(base, stem):
    return json.loads((base / (stem + ".json")).read_text())


def projection(origin):
    x, y = origin
    return f"+proj=aeqd +lon_0={x} +lat_0={y} +datum=WGS84 +units=m"


def station(network, survey, name):
    key, i = network["nodes"][name]
    if isinstance(key, str):
        return survey["lines"][key]["points"][i][:2]
    return [key, i]


def compare(neighbour):
    home = Path(__file__).resolve().parents[1] / "public/la-plagne"
    ours, theirs = read(home, "survey"), read(neighbour, "survey")
    other_ids = {line.get("id") for line in theirs["lifts"].values()}
    trams = [ours["lifts"][key] for key in ("710d73", "f9ecf9")]
    assert not any(car["id"] in other_ids for car in trams)
    change = Transformer.from_crs(projection(theirs["origin"]), projection(ours["origin"]), always_xy=True)
    arcs = read(neighbour, "sectors/peisey-vallandry/network")
    plagne = read(home, "sectors/montchavin/network")
    east = {}
    for key in ("televillage-top", "peisey-load"):
        p = station(arcs, theirs, "peisey-vallandry/" + key)
        east[key] = change.transform(*p)
    print("Les Arcs stations in La Plagne metres", {k: [round(v, 1) for v in p] for k, p in east.items()})
    for key, drive in zip(("vanoise-express-top", "vanoise-peisey-base"), (trams[0]["points"][-1], trams[1]["points"][0])):
        at = station(plagne, ours, "montchavin/" + key)
        distances = [round(dist(at, v), 1) for v in east.values()]
        assert dist(at, drive[:2]) <= 25
        assert min(distances) < 50 and max(distances) < 65
        print(key, at, "distance to drive", round(dist(at, drive[:2]), 1), "metres, to both stations", distances)
    pair = ["montchavin/vanoise-express-top", "montchavin/vanoise-peisey-base"]
    assert any([e["from"], e["to"]] == pair for e in plagne["edges"])
    assert not any(e["from"] == pair[1] or e["to"] == pair[0] for e in plagne["edges"])


if __name__ == "__main__":
    from argparse import ArgumentParser

    parser = ArgumentParser(description=__doc__)
    parser.add_argument("repository", default="../3d-les-arcs", nargs="?", type=Path)
    compare(parser.parse_args().repository / "public/les-arcs")
