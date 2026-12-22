"""Read-only checks for a hand-authored light/shadow study and its native PNG."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


def read_png(path):
    with Image.open(path) as source:
        if source.format != "PNG" or getattr(source, "n_frames", 1) != 1:
            raise ValueError(f"{path} needs a single-frame PNG")
        return np.asarray(source.convert("RGBA"))


def inspect(study, art, reason=""):
    """Measure registration and visible swatches only. Do not infer lighting."""
    reason = reason.strip()
    errors = []
    result = {"study_size": list(study.shape[1::-1]), "art_size": list(art.shape[1::-1])}
    for key, frame in (("study", study), ("art", art)):
        alpha = frame[:, :, 3]
        partial = int(np.count_nonzero((alpha != 0) & (alpha != 255)))
        result[key + "_partial_alpha"] = partial
        if partial:
            errors.append(key + "_partial_alpha")

    mask = study[:, :, 3] > 0
    if study.shape[:2] != art.shape[:2]:
        result["mask_delta"] = None
        errors.append("size_mismatch")
    else:
        result["mask_delta"] = int(np.count_nonzero(mask ^ (art[:, :, 3] > 0)))
        if result["mask_delta"]:
            errors.append("silhouette_mismatch")

    colors, counts = np.unique(study[mask, :3], axis=0, return_counts=True)
    result["visible_colors"] = len(colors)
    result["swatches"] = [
        {"rgb": "#" + bytes(c).hex().upper(), "pixels": int(n)}
        for c, n in zip(colors[:8], counts[:8])
    ]
    if not np.all(colors == colors[:, :1]):
        errors.append("non_gray_study")
    if len(colors) > 2:
        errors.append("extra_study_colors")
    if len(colors) < 2:
        if not reason:
            errors.append("missing_value_group")
        else:
            result["flat_reason"] = reason
    result["errors"] = errors
    result["format_ok"] = not errors
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--study", type=Path, required=True)
    parser.add_argument("--art", type=Path, required=True)
    parser.add_argument("--flat-reason", default="", help="Explain an intentional single group or blank placeholder")
    parser.add_argument("--report", type=Path, help="Write a new JSON file, never replace an existing file")
    args = parser.parse_args()
    try:
        if args.study.samefile(args.art):
            parser.error("Provide separate study and art files")
        result = inspect(read_png(args.study), read_png(args.art), args.flat_reason)
        output = json.dumps(result, indent=2, ensure_ascii=False)
        if args.report:
            if args.report.suffix.lower() != ".json":
                parser.error("Use a new .json path for the report")
            args.report.parent.mkdir(parents=True, exist_ok=True)
            with args.report.open("x", encoding="utf-8") as stream:
                stream.write(output + "\n")
        print(output)
        return int(not result["format_ok"])
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    raise SystemExit(main())
