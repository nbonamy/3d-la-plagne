"""Cross-check every named winter departure against SAP's four-page timetable."""
from collections import Counter
import json
import re
import pymupdf
from extract import CACHE, ROOT
from inventory import items
from survey import slug


def scheduled():
    with pymupdf.open(CACHE / 'times.pdf') as doc:
        for page in doc:
            lines = [text.strip() for text in page.get_text().splitlines()]
            for i, line in enumerate(lines):
                # The shuttle table uses the service names alone. The winter
                # bulletin supplies their types (a tram and a gondola).
                if line in ('Télémétro', 'Télébus'):
                    yield ('TRAM' if line == 'Télémétro' else 'GONDOLA'), slug(line)
                if line.startswith('Funiplagne Grande Rochette'):
                    yield 'FUNITEL', 'funiplagne'
                names = {
                    'Téléski': 'SURFACE_LIFT', 'Télésiège': 'CHAIRLIFT', 'Tapis': 'MAGIC_CARPET',
                    'Télécorde': 'ROPE_TOW', 'Télécabine': 'GONDOLA', 'Téléphérique': 'TRAM',
                }
                kind, _, title = line.partition(' ')
                if kind not in names:
                    continue
                key = slug(re.sub(r' \(\d\)$', '', title))
                if key == 'vanoise-express':
                    side = lines[i+1]
                    assert side in ('côté Peisey', 'côté Coches')
                    if side == 'côté Peisey':
                        key = 'vanoise-peisey'
                if key == 'belle-plagne' and kind == 'Tapis':
                    key = 'tapis-belle-plagne'
                if key == 'montalbert' and kind == 'Téléski':
                    key = 'tk-montalbert'
                yield names[kind], key.replace('borseliers-iii', 'borseliers-3').replace('sucette-de-montchavin', 'sucette')


if __name__ == '__main__':
    winter = items()
    game = json.loads((ROOT / 'catalog.json').read_text())
    actual = Counter()
    for service in game['lifts'].values():
        grade = winter[service['bulletin'][0]]['grade']
        actual[(grade.removeprefix('DETACHABLE_'), service['start'])] += 1
    official = Counter(scheduled())
    assert actual == official, (actual-official, official-actual)
    print(sum(official.values()), 'timetable entries matched by name and type')
