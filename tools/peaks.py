"""Find the nearest high point to each label, retaining IGN's feature number."""
import json
from pathlib import Path
import numpy as np
from geo import topo, xy, ign, horizon

BOXES = [(-16500, -14200, 17500, 18500), (-5000, 18500, 20400, 39200)]
NAMES = [
    'Mont Jovet', 'Mont des Archets', 'Pas des Brebis', 'Roc du Bécoin',
    'Tête du Fornelet', 'Tête du Jarset', 'Roc des Verdons',
    'Mont de la Guerre', 'La Grande Rochette', 'Roc du Diable', 'Roche de Mio',
    'Dos de la Vellière', 'Mont Saint-Jacques', 'Tête des Arpettes', 'Le Dos Rond',
    'Mont des Croix', 'La Frête de l’Arc', 'Becqui Rouge',
    'Sommet de Bellecôte', 'Dôme des Pichères', 'Roc du Grand Renard',
    'Dôme de la Sache', 'Mont Pourri', 'Aiguille Grive', 'Aiguille Rousse', 'Aiguille Rouge',
    'La Grande Motte', 'La Grande Casse', 'Le Grand Bec', 'Becca Motta', 'Pointe des Volnets',
    'Tour du Merle', 'Dent du Villard', 'Crêt du Feu',
    'Mont Blanc', 'Dôme du Goûter', 'Mont Tondu', 'Pointe de la Terrasse', 'Pointe de la Combe Neuve',
    'Le Roignais', 'La Pierra Menta', 'Mont Rosset', 'Pointe de la Portette', 'Pointe du Col',
]
# Issued elevations from the winter plan and the Mont Blanc campaign.
PUBLISHED = {'Mont Blanc': 4807, 'Mont Jovet': 2558, 'Mont Saint-Jacques': 2407, 'Roc du Bécoin': 2594, 'Roche de Mio': 2739, 'La Grande Rochette': 2508,
             'Roc des Verdons': 2500, 'Sommet de Bellecôte': 3417, 'Mont de la Guerre': 2290}


def build():
    index = {n.casefold().replace('’', "'"): n for n in NAMES}
    known = {}
    for bounds in BOXES:
        for props, coords in topo('detail_orographique', bounds):
            label = (props['toponyme'] or '').casefold()
            if label not in index or props['nature'] not in ('Rochers', 'Sommet'):
                continue
            name = index[label]
            x, y = map(round, xy(*coords[:2]))
            radius = 150
            if name in ('Roche de Mio', 'Roc des Verdons', 'Roc du Bécoin', 'Becqui Rouge', 'Mont Jovet'):
                radius = 220
            e, n = np.mgrid[x-radius:x+radius+1:2, y-radius:y+radius+1:2]
            sample = horizon if name == 'Mont Blanc' else ign((x-radius-20, y-radius-20, x+radius+20, y+radius+20))
            z = sample(e, n)
            i = np.unravel_index(z.argmax(), z.shape)
            altitude = round(float(z[i]))
            point = [int(e[i]), int(n[i])]
            if min(*i, radius-max(i)) <= 2:
                raise ValueError(f'Check ridge at {name}')
            known[name] = dict(name=name, at=point, altitude=PUBLISHED.get(name, altitude), ign=props['cleabs'])
    return [known[name] for name in NAMES]


if __name__ == '__main__':
    rows = build()
    Path('src/peaks.json').write_text('[\n' + ',\n'.join('  ' + json.dumps(p, ensure_ascii=False) for p in rows) + '\n]\n')
