"""Local snow grading in metres. Leave the land outside each feathered strip untouched."""
import numpy as np

# Each strip uses two ENH controls, a flat half-width and a blend radius.
# The terminal terraces span multiple boarding areas. They are shared by
# descending and ascending riders, so the floor has to meet both edges.
WORKS = [
    # Col de Forcle, covered interchange between the two gondolas
    ((5, -1144, 2271), (102, -1136, 2275), 27, 65),
    ((15, -1144, 2273), (83, -1128, 2272), 20, 45),
    # Bellecôte and the three snow fronts with steep summer verges
    ((-236, 783, 1932), (-115, 773, 1933), 28, 54),
    ((-215, 822, 1931), (-118, 804, 1932), 20, 43),
    ((-424, -3644, 1966), (-320, -3617, 1971), 16, 43),
    ((-573, -5426, 1250), (-552, -5424, 1249), 12, 27),
    ((2585, 4559, 1661), (2486, 4547, 1663), 15, 40),
    ((2915, 6040, 1207), (2920, 6082, 1205), 12, 33),
    # Col de la Chiaupe and the approach to the Chalet de Bellecôte chair
    ((3787, -1574, 2509), (3758, -1545, 2509), 21, 45),
    ((3762, -1546, 2509), (3714, -1477, 2508), 15, 36),
    ((3514, -607, 2288), (3334, -625, 2282), 15, 35),
    # Shallow cuts and ski bridges on traverses
    ((-3944, 2744, 1449), (-4118, 2801, 1449), 18, 54),
    ((-5104, 2204, 1656), (-5022, 2278, 1654), 12, 35),
    ((-236, 170, 2098), (-155, 94, 2099), 28, 55),
    ((524, -721, 2221), (465, -627, 2217), 18, 48),
    ((-1584, -1271, 2295), (-1637, -1274, 2292), 13, 30),
    ((-1972, -2024, 2383), (-1990, -2055, 2383), 11, 25),
    ((600, -2014, 2270), (531, -1933, 2267), 16, 37),
    ((1473, 1370, 2372), (1436, 1431, 2371), 15, 32),
    ((5632, -943, 3016), (5574, -955, 3016), 18, 36),
    ((77, -3507, 2070), (56, -3502, 2070), 11, 24),
    ((724, -1407, 2364), (757, -1452, 2365), 12, 26),
    ((2351, 3266, 2116), (2452, 3189, 2114), 13, 36),
    ((-4121, 2789, 1450), (-4207, 2840, 1448), 18, 38),
    ((-399, -3584, 1962), (-420, -3638, 1965), 14, 33),
    ((-158, 850, 1927), (-206, 832, 1930), 10, 23),
    ((1306, 1752, 2314), (1247, 1786, 2316), 13, 30),
    ((-603, -234, 2148), (-634, -225, 2147), 12, 27),
    ((-1633, 167, 1973), (-1613, 218, 1966), 12, 27),
    ((-725, -848, 2234), (-720, -751, 2233), 15, 30),
    ((-5095, 2336, 1617), (-5004, 2396, 1616), 14, 32),
    ((995, 568, 2232), (949, 545, 2230), 12, 28),
    ((-3394, 1111, 1824), (-3372, 1150, 1822), 12, 26),
    ((2332, 5620, 1363), (2338, 5647, 1361), 11, 25),
    ((536, -1941, 2267), (505, -1875, 2245), 14, 29),
    # The surface DEM follows the rock 43 m above the middle of the Tunnel.
    # This profile is the ski floor. A separate shell carries the roof.
    ((1534, 642, 2313), (1400, 682, 2309), 11, 26),
]


# Sculpted snow in the play areas. Each tuple is a crest in projected
# metres, downhill bearing, maximum build-up and half width. The bypass
# at the side of each feature stays on the underlying survey.
ROLLERS = [
    # Riders Nation on the left of Mont Blanc
    (1888, 2657, 40, 2.4, 10), (2021, 2751, 43, 2.6, 9),
    (2132, 2925, 55, 3.2, 11), (2203, 2973, 57, 2.7, 11),
    # Parallel boardercross
    (2024, 2568, 62, 2.2, 11), (2076, 2596, 62, 2.7, 11), (2120, 2620, 62, 2.4, 11),
    (2187, 2682, 5, 1.5, 10), (2241, 2767, 27, 1.7, 10),
    # Champagny boardercross
    (851, -2327, -142, 1.9, 11), (812, -2387, -175, 1.3, 11),
    (822, -2451, 163, 2.4, 11), (781, -2482, -91, 1.6, 11),
    (666, -2630, -151, 2.5, 11), (618, -2658, -137, 1.9, 11),
    # Fun Slope and Buffalo Park
    (1079, 1831, -67, 1.1, 10), (854, 1845, -167, 1.3, 10), (775, 1631, -146, 1.4, 10),
    (753, 1581, -176, 1.4, 10), (678, 1354, -156, 1.2, 10), (728, 1125, -173, 1.3, 10),
    (-1805, -1222, -32, 1.6, 8), (-1850, -1091, -23, 1.6, 8), (-1856, -996, 11, 1.4, 8),
]


def grade(e, n, z):
    left, right, bottom, top = e.min(), e.max(), n.min(), n.max()
    for (x, y, h), (u, v, k), pad, reach in WORKS:
        if max(x, u)+reach < left or min(x, u)-reach > right or max(y, v)+reach < bottom or min(y, v)-reach > top:
            continue
        dx, dy = u-x, v-y
        t = np.clip(((e-x)*dx + (n-y)*dy) / (dx*dx+dy*dy), 0, 1)
        radius = np.hypot(e-x-dx*t, n-y-dy*t)
        blend = np.clip((reach-radius)/(reach-pad), 0, 1)
        z += blend*blend*(3-2*blend)*(h + t*(k-h) - z)
    for x, y, bearing, height, width in ROLLERS:
        if not (left-22 < x < right+22 and bottom-22 < y < top+22):
            continue
        a = np.radians(bearing)
        along = (e-x)*np.sin(a) + (n-y)*np.cos(a)
        side = (e-x)*np.cos(a) - (n-y)*np.sin(a)
        slope = np.clip(1-abs(along)/np.where(along < 0, 13, 9), 0, 1)
        taper = np.clip((width-abs(side))/5, 0, 1)
        z += height * slope * taper*taper*(3-2*taper)
    return z
