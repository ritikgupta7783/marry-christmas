#!/usr/bin/env python3
"""Procedurally create the scene manifest consumed by the Three.js Christmas world.

The Python generator is part of the actual build pipeline: it deterministically
creates the forest, path lights, gift placements, cottages and scenic landmarks.
"""
from __future__ import annotations
import json, math, random
from pathlib import Path

SEED = 12252026
rng = random.Random(SEED)

def build_world():
    trees = []
    for i in range(58):
        angle = rng.random() * math.tau
        radius = rng.uniform(8.0, 19.5)
        trees.append({
            "x": round(math.cos(angle) * radius, 3),
            "z": round(math.sin(angle) * radius, 3),
            "height": round(rng.uniform(2.2, 5.2), 3),
            "radius": round(rng.uniform(.8, 1.55), 3),
            "kind": "fir" if i % 4 else "spruce",
            "glow": i % 9 == 0
        })

    lanterns = []
    for i in range(18):
        z = 9 - i * 1.05
        side = -1 if i % 2 == 0 else 1
        x = side * (2.15 + .18 * math.sin(i * .6))
        lanterns.append({"x": round(x, 3), "z": round(z, 3),
                         "height": round(rng.uniform(1.65, 2.05), 3)})

    gifts = []
    for i in range(13):
        a = rng.random() * math.tau
        r = rng.uniform(2.4, 5.2)
        gifts.append({"x": round(math.cos(a)*r, 3), "z": round(math.sin(a)*r, 3),
                      "scale": round(rng.uniform(.72, 1.12), 2),
                      "color": ["#a83f50", "#176e68", "#b18a4d", "#344f7b"][i % 4],
                      "wish": [
                          "May the little things bring you the biggest joy.",
                          "May your heart feel at home wherever you go.",
                          "Wishing you a year full of beautiful beginnings.",
                          "You are more loved than you know.",
                          "May wonder find you in ordinary moments."
                      ][i % 5]})

    cottages = [
        {"x": -10.5, "z": -3.5, "scale": 1.0},
        {"x": 11.5, "z": -7.0, "scale": 1.25},
        {"x": -13.0, "z": 7.5, "scale": .82}
    ]
    return {
        "seed": SEED,
        "world": {"radius": 23, "forestCount": len(trees), "snowCount": 1050},
        "trees": trees, "lanterns": lanterns, "gifts": gifts,
        "cottages": cottages,
        "path": {"width": 2.3, "points": [[0, 11], [0.2, 7], [-.35, 3], [0, -2], [.15, -8]]},
        "lake": {"x": 8.2, "z": 5.5, "radius": 4.3},
        "mountains": [{"x": -18+i*6, "z": -19-rng.random()*4,
                       "height": round(rng.uniform(5, 9), 2)} for i in range(7)]
    }

def main():
    out = Path("public")
    out.mkdir(exist_ok=True)
    target = out / "world.json"
    target.write_text(json.dumps(build_world(), indent=2), encoding="utf-8")
    print(f"Generated {target} — {58} forest trees, {18} lanterns, {13} gifts")

if __name__ == "__main__":
    main()
