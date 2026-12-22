"""Inspect artist-selected pixel paths and compare two registered sprites. No image edits."""
import argparse
from itertools import groupby
import json
from pathlib import Path

import numpy as np
from PIL import Image


def colour(code):
    if not isinstance(code, str) or len(code) != 7 or not code.startswith('#'):
        raise ValueError(f"Expected #rrggbb, got {code!r}")
    rgb = bytes.fromhex(code[1:])
    if len(rgb) != 3:
        raise ValueError(f"Invalid RGB {code}")
    return np.frombuffer(rgb, dtype=np.uint8)


def line_test(samples, kind):
    """Positions measured along the major axis. Repeated rational periods are valid."""
    if kind not in ('line', 'arc'):
        raise ValueError('kind must be line or arc')
    if len(samples) < 3:
        raise ValueError('Use at least three scan lines')
    missing = [i for i, p in enumerate(samples) if p is None]
    if missing:
        return {'missing': missing}
    runs = [len(list(g)) for _, g in groupby(samples)]
    diff = np.diff(samples)
    issues = {}
    if (diff > 0).any() and (diff < 0).any():
        issues['reversal'] = True
    if (np.abs(diff) > 1).any():
        issues['gap_or_wrong_axis'] = (np.flatnonzero(abs(diff) > 1) + 1).tolist()
    if kind == 'line':
        # A digitally straight line advances by floor(k*s) or ceil(k*s)
        # over any interval of k pixels. No assumption about the starting phase.
        y = np.array(samples)
        for k in range(1, len(samples) // 2 + 1):
            span = y[k:] - y[:-k]
            if int(span.max() - span.min()) > 1:
                issues['uneven'] = dict(span=k, start_offsets=[int(span.argmin()), int(span.argmax())])
                break
    else:
        # Only full runs in a single monotonic octant of a curve are comparable.
        interior = runs[1:-1]
        if len(interior) < 3:
            issues['short_arc_review'] = True
        elif interior != sorted(interior) and interior != sorted(interior, reverse=True):
            issues['non_monotone'] = True
    return issues


def junctions(rows, extra, samples, base, offset, declared, direction):
    """Only separate declared, isolated T joints with a connected transverse stem."""
    extra_set = set(extra)
    found = []
    for x in declared:
        i = x - base
        if x not in extra_set or x-1 in extra_set or x+1 in extra_set:
            continue
        if i < 1 or i+1 >= len(samples) or samples[i-1] != samples[i] or samples[i+1] != samples[i]:
            continue
        # The first pixel must be followed by two more 8-connected pixels away from the seam.
        p = samples[i] - offset
        if not 0 <= p + 3*direction < rows.shape[1] or not rows[i, p+direction]:
            continue
        through = {i}
        for step in (2, 3):
            through = {j for v in through for j in (v-1, v, v+1)
                       if 0 <= j < len(rows) and rows[j, p+step*direction]}
        if through:
            found.append(x)
    return found


def measure(rgba, spec, ink):
    x0, y0, x1, y1 = spec['rect']
    if not (0 <= x0 <= x1 < rgba.shape[1] and 0 <= y0 <= y1 < rgba.shape[0]):
        raise ValueError(f"Invalid rect for {spec['name']}")
    tile = rgba[y0:y1 + 1, x0:x1 + 1]
    choice = spec['color']
    mask = tile[..., 3] != 0
    if choice == 'body':
        mask &= (tile[..., :3] != ink).any(axis=-1)
    elif choice != 'visible':
        mask &= (tile[..., :3] == colour(choice)).all(axis=-1)
    scan = spec['scan']
    if scan not in ('left', 'right', 'top', 'bottom'):
        raise ValueError(f"Unknown scan direction: {scan}")
    horizontal = scan in ('top', 'bottom')
    base, offset = (x0, y0) if horizontal else (y0, x0)
    samples, extra = [], []
    rows = mask.T if horizontal else mask
    for i, row in enumerate(rows):
        positions = np.flatnonzero(row)
        if not len(positions):
            samples.append(None)
            continue
        p = int(positions[0] if scan in ('top', 'left') else positions[-1])
        samples.append(p + offset)
        if spec.get('thin') and ((p > 0 and row[p-1]) or (p+1 < len(row) and row[p+1])):
            extra.append(base+i)
    issues = line_test(samples, spec['kind'])
    for k in ('missing', 'gap_or_wrong_axis'):
        if k in issues:
            issues[k] = [base+i for i in issues[k]]
    if 'uneven' in issues:
        obj = issues['uneven']
        obj['starts'] = [base+i for i in obj.pop('start_offsets')]
    declared = spec.get('junctions', [])
    if declared and (not spec.get('thin') or choice in ('body', 'visible')):
        raise ValueError('Declare junctions only on a thin, colour-selected seam')
    found = junctions(rows, extra, samples, base, offset, declared, 1 if scan in ('top', 'left') else -1)
    unexpected = sorted(set(extra) - set(found))
    if unexpected:
        issues['adjacent_thickness'] = unexpected
    if set(declared) - set(found):
        issues['unconfirmed_junctions'] = sorted(set(declared) - set(found))
    return {'axis': 'x' if horizontal else 'y', 'start': base,
            'junctions': found,
            'samples': samples, 'runs': [len(list(g)) for _, g in groupby(samples)],
            'review': issues}


def stats(image, plan, ink, limit):
    visible = image[..., 3] != 0
    count = len(np.unique(image[visible, :3], axis=0))
    partial = int((visible & (image[..., 3] != 255)).sum())
    paths = {s['name']: measure(image, s, ink) for s in plan}
    return dict(size=list(image.shape[1::-1]), visible=int(visible.sum()),
                partial_alpha=partial, colours=count, limit=limit, over_limit=count > limit,
                paths=paths, review=[k for k, item in paths.items() if item['review']])


def load(path):
    with Image.open(path) as im:
        return np.array(im.convert('RGBA'))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--image', type=Path, required=True)
    p.add_argument('--previous', type=Path)
    p.add_argument('--plan', type=Path, required=True)
    p.add_argument('--ink', default='#11102e')
    p.add_argument('--limit', type=int, required=True)
    p.add_argument('--report', type=Path, required=True)
    args = p.parse_args()
    if args.limit < 1 or args.report.suffix.lower() != '.json':
        p.error("Provide a positive colour limit and .json report path")
    if any(src and src.resolve() == args.report.resolve() for src in (args.plan, args.image, args.previous)):
        p.error("Report must not overwrite any input")
    plan = json.loads(args.plan.read_text(encoding='utf-8-sig'))
    if not isinstance(plan, list) or not plan or len(set(s['name'] for s in plan)) != len(plan):
        p.error('Plan must contain one or more uniquely named paths')
    ink = colour(args.ink)
    image = load(args.image)
    data = dict(plan=plan, new=stats(image, plan, ink, args.limit))
    if args.previous:
        prev = load(args.previous)
        if prev.shape != image.shape:
            p.error("Align both images on equal canvases first")
        # Colour roles can shift between revisions. Preserve identical observation boxes.
        old_plan = [dict(s, color=s.get('previous_color', s['color']),
                         junctions=s.get('previous_junctions', s.get('junctions', []))) for s in plan]
        data['previous'] = stats(prev, old_plan, ink, args.limit)
        a, b = image[..., 3] != 0, prev[..., 3] != 0
        data['alpha_xor'] = int((a ^ b).sum())
        data['silhouette_iou'] = round(float((a & b).sum()) / max(int((a | b).sum()), 1), 7)
        data['changed_in_overlap'] = int((a & b & (image != prev).any(-1)).sum())
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    for name in ('previous', 'new'):
        if name in data:
            r = data[name]
            print(name, r['size'], 'colours', r['colours'], 'review', r['review'])
    if data['new']['partial_alpha'] or data['new']['over_limit']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
