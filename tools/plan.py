"""Reconcile the embedded ski and lift name layers in both official winter plans.

The two maps use different type weights for pistes, lifts and places.
Curved labels often have one PDF span per letter. Recover runs of text and
consume them completely using the bulletin vocabulary and named equivalents.
The visual check covers graphical logos, pictograms and route connections.
"""
from functools import lru_cache

import pymupdf

from extract import CACHE
from inventory import items
from survey import slug

# Names that read differently on the plan or stand for a whole route.
# Preserve both bulletin IDs even when the small-scale drawing has one word.
PISTES = {
    'trieuse': [11129, 3610], 'levasset': [3601, 3648], 'montalbert': [3716, 12076],
    'mira': [11123, 12080], 'edmondblanchoz': [11184, 12079], 'fornelet': [3711, 12082],
    'croes': [11121], 'murs': [3672], 'lugepark': [11231], 'stadejlcretier': [12068],
    'carolley': [3666], 'bouquetin': [12112],
}
LIFTS = {
    'glaciers1': [12837, 12864], 'vanoiseexpress': [3706, 10221], 'telecorde': [3622],
    'borseliers3': [3657], 'sauget': [3697],
}


def normal(label):
    return slug(label).replace('-', '')


def layer(document, lifts):
    with pymupdf.open(CACHE / (document + '.pdf')) as pdf:
        page = pdf[0]
        cut = page.rect.width * (.475 if document == 'paradiski' else 0)
        names = []
        for block in page.get_text('dict', flags=0)['blocks']:
            for line in block.get('lines', []):
                for span in line['spans']:
                    if span['bbox'][0] < cut or span['color'] != 0x231f20:
                        continue
                    if lifts:
                        if span['font'] != 'Barlow-Bold' or round(span['size']) != 7:
                            continue
                    elif span['font'] != 'Barlow-Medium':
                        continue
                    names.append(span['text'])
        whole = normal(''.join(names))
        # The right crop of the Champagny inset cuts through three names
        # on the glacier. All three are also complete in the main view.
        if document == 'plan' and lifts:
            assert whole.endswith('glaciebellechale')
            whole = whole.removesuffix('glaciebellechale')
        return whole


def vocabulary(lifts):
    rows = items()
    names = {}
    for key, row in rows.items():
        if (row['kind'] == 'LIFT') == lifts:
            names.setdefault(normal(row['name']), []).append(key)
    names.update(LIFTS if lifts else PISTES)
    assert all((rows[k]['kind'] == 'LIFT') == lifts for group in names.values() for k in group)
    return names


def read_labels(document, lifts):
    text = layer(document, lifts)
    names = vocabulary(lifts)
    names = sorted(names, key=lambda x: (-len(x), x))
    end = 0

    @lru_cache
    def parse(i):
        nonlocal end
        end = max(end, i)
        if i == len(text):
            return []
        for name in names:
            if text.startswith(name, i):
                tail = parse(i+len(name))
                if tail is not None:
                    return [name] + tail

    labels = parse(0)
    assert labels, (document, lifts, 'Review map near', text[max(0, end-12):end], text[end:end+40])
    print(document, 'lifts' if lifts else 'pistes', len(labels), 'labels,', len(set(labels)), 'distinct')
    return set(labels)


if __name__ == '__main__':
    rows = items()
    for lifts in (False, True):
        labels = read_labels('plan', lifts)
        outside = read_labels('paradiski', lifts) - labels
        assert not outside, ('New Paradiski label', outside)
        mapping = vocabulary(lifts)
        shown = {k for label in labels for k in mapping[label]}
        kind = 'LIFT' if lifts else 'DOWNHILL_SKIING'
        extra = [r['name'] for k, r in rows.items() if r['kind'] == kind and k not in shown]
        print(len(extra), 'additional bulletin names without a distinct text label:', ', '.join(extra))
