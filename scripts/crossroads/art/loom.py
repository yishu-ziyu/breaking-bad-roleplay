"""Offline compiler for Before Dark's dressed cast. See README.md for inputs."""

import argparse
import gzip
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from scipy.sparse import csr_matrix
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

HERE = Path(__file__).resolve().parent
# Kept in sync with world/rig.ts. The header and vertex streams are little-endian.
POSITION_SCALE = 15_000
MORPH_SCALE = 500_000
TEXTURE_WIDTH = {
    "skin": 1536,
    "outfit": 768,
    "footwear": 256,
    "brows": 256,
    "lashes": 256,
    "eyes": 512,
    "hair": 768,
}


@dataclass(frozen=True)
class Look:
    frame: str
    mix: list[float]
    age: float
    build: float
    height: float
    shape: dict[str, float]
    skin: str
    outfit: str
    shoes: str
    hair: str
    brows: str
    iris: str


@dataclass
class Part:
    kind: str
    texture: str
    points: np.ndarray
    normals: np.ndarray
    uv: np.ndarray
    indices: np.ndarray
    bones: np.ndarray
    weights: np.ndarray
    morphs: dict[str, np.ndarray]


class Sources:
    """Read only the named graphical files from the two pinned CC0 distributions."""

    def __init__(self, data: Path, pack: Path):
        roots = {"data": data.resolve(), "pack": pack.resolve()}
        self.paths = {}
        self.textures = {}
        for line in (HERE / "inputs.sha256").read_text().splitlines():
            expected, key = line.split("  ", 1)
            prefix, rel = key.split("/", 1)
            root = roots[prefix]
            path = (root / rel).resolve()
            if not path.is_relative_to(root) or not path.is_file():
                raise ValueError(f"Missing local asset: {key}")
            if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise ValueError(f"Asset version differs: {key}")
            self.paths[key] = path
            if path.suffix == ".png":
                # The system pack contains other materials. Resolve by the
                # verified member name, never by globbing the input directory.
                group, slot, _ = rel.split("/")
                name = path.stem if group == "eyes" else "face_" + slot if group == "skins" else slot
                if name in self.textures:
                    raise ValueError(f"Ambiguous texture: {name}")
                self.textures[name] = path

    def __getitem__(self, name: str) -> Path:
        if name not in self.paths:
            raise ValueError(f"Asset is not listed in inputs.sha256: {name}")
        return self.paths[name]


@cache
def geometry(filename: Path):
    """Preserve OBJ source order. Helper positions drive the rig, not the rendered surface."""
    points, uvs, faces, texcoords = [], [], [], []
    with filename.open() as source:
        for line in source:
            if line.startswith("v "):
                points.append(line.split()[1:4])
            elif line.startswith("vt "):
                uvs.append(line.split()[1:3])
            elif line.startswith("g ") and filename.name == "base.obj" and line.strip() != "g body":
                break
            elif line.startswith("f "):
                polygon = [p.split("/") for p in line.split()[1:]]
                for n in range(2, len(polygon)):
                    triangle = [polygon[0], polygon[n - 1], polygon[n]]
                    faces.append([v[0] for v in triangle])
                    texcoords.append([v[1] for v in triangle])
    return (
        np.array(points, float),
        np.array(uvs, float),
        np.array(faces, int) - 1,
        np.array(texcoords, int) - 1,
    )


@cache
def binding(path: Path, count: int):
    """A garment vertex follows a triangle of the adjusted base plus an offset."""
    triangles, blends, offsets, scales = [], [], [], {}
    source, _, mask = path.read_text().partition("delete_verts")
    for line in source.splitlines():
        row = line.split()
        if not row:
            continue
        if row[0].endswith("_scale"):
            scales["xyz".index(row[0][0])] = (int(row[1]), int(row[2]), float(row[3]))
        elif row[0].isdigit():
            if len(row) == 1:
                row = row * 3 + ["1", "0", "0", "0", "0", "0"]
            if len(row) != 9:
                raise ValueError(f"Bad binding in {path.name}: {row}")
            triangles.append(row[:3])
            blends.append(row[3:6])
            offsets.append(row[6:9])
    hidden = set()
    for a, b in re.findall(r"(\d+)(?:\s*-\s*(\d+))?", mask):
        hidden.update(range(int(a), int(b or a) + 1))
    indices = np.repeat(np.arange(len(blends)), 3)
    proxy = csr_matrix(
        (np.array(blends, float).ravel(), (indices, np.array(triangles, int).ravel())),
        shape=(len(blends), count),
    )
    return proxy, scales, np.array(offsets, float), hidden


def unit(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-9)


def aim(old, new):
    a, b = unit(old), unit(new)
    axis = np.cross(a, b)
    angle = np.arctan2(np.linalg.norm(axis), a @ b)
    return Rotation.from_rotvec(unit(axis) * angle).as_matrix()


def normals(points, faces):
    normal = np.zeros_like(points)
    corners = points[faces]
    face_normals = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    for i in range(3):
        np.add.at(normal, faces[:, i], face_normals)
    return unit(normal)


def animated_bones():
    names = ["root", "spine03", "spine01", "neck01", "head", "eye.L", "eye.R"]
    for side in ("L", "R"):
        names += [
            name + "." + side
            for name in (
                "clavicle",
                "upperarm01",
                "lowerarm01",
                "wrist",
                "upperleg01",
                "lowerleg01",
                "foot",
            )
        ]
        names += [f"finger{i}-{j}.{side}" for i in range(1, 6) for j in range(1, 4)]
    return names


class Rig:
    def __init__(self, src: Sources):
        self.src = src
        self.base, self.uv, self.faces, self.texcoords = geometry(src["data/3dobjs/base.obj"])
        self.skeleton = json.loads(src["data/rigs/default.mhskel"].read_text())
        raw = json.loads(src["data/rigs/default_weights.mhw"].read_text())
        if any(item["license"] != "CC0" for item in (raw, self.skeleton)):
            raise ValueError("The pinned CC0 skeleton and skin weights are required")
        self.names = animated_bones()
        self.parents = [self.find_parent(self.skeleton["bones"][n]["parent"]) for n in self.names]
        # Merge twist, pelvis and high-frequency facial bones into the nearest
        # animated parent. Preserve the fingers for phone, pen and cup poses.
        weights = np.zeros((len(self.base), len(self.names)))
        for bone, pairs in raw["weights"].items():
            if not pairs:
                continue
            entries = np.array(pairs)
            weights[entries[:, 0].astype(int), self.find_parent(bone)] += entries[:, 1]
        weights[weights.sum(1) < 1e-5, 0] = 1
        self.weights = weights / weights.sum(1, keepdims=True)
        self.shapes = {}
        self.expressions = self.expression_targets()

    def find_parent(self, name):
        while name and name not in self.names:
            name = self.skeleton["bones"][name]["parent"]
        return self.names.index(name) if name else -1

    def joint(self, body, name):
        vertices = self.skeleton["joints"][self.skeleton["bones"][name]["head"]]
        return body[vertices].mean(0)

    def morph(self, name):
        if name not in self.shapes:
            delta = np.zeros_like(self.base)
            path = self.src[f"data/targets/{name}.target"]
            values = np.loadtxt(path, ndmin=2)
            delta[values[:, 0].astype(int)] = values[:, 1:]
            self.shapes[name] = delta
        return self.shapes[name]

    def human(self, look: Look):
        body = self.base.copy()
        for family, blend in zip(("caucasian", "african", "asian"), look.mix, strict=True):
            if not blend:
                continue
            for age, fraction in (("young", 1 - look.age), ("old", look.age)):
                body += self.morph(f"macrodetails/{family}-{look.frame}-{age}") * (blend * fraction)
        if look.build:
            size = "max" if look.build > 0 else "min"
            body += self.morph(
                f"macrodetails/universal-{look.frame}-young-averagemuscle-{size}weight"
            ) * abs(look.build)
        for name, amount in look.shape.items():
            part = name.split("-")[0]
            for side in ["l-", "r-"] if part == "cheek" else [""]:
                body += self.morph(f"{part}/{side}{name}") * amount
        return body

    def expression_targets(self):
        def face(name):
            return self.morph("expression/units/caucasian/" + name)

        def both(name):
            return face(name.replace("*", "left")) + face(name.replace("*", "right"))

        return {
            "blink": both("eye-*-closure"),
            "talk": face("mouth-open") * 0.42 + face("mouth-parling") * 0.4,
            "smile": face("mouth-corner-puller") * 0.84,
            "brow": both("eyebrows-*-up") * 0.97,
            "frown": both("eyebrows-*-down")
            + face("mouth-compression") * 0.35
            + both("eye-*-slit") * 0.2,
            "inner": both("eyebrows-*-inner-up") * 0.97 + face("mouth-depression") * 0.24,
        }

    def posture(self, body):
        """Move each A-pose into the relaxed rest pose expected by world/people.ts."""
        rest = np.stack([self.joint(body, n) for n in self.names])
        end = rest.copy()
        turns = np.repeat(np.eye(3)[None], len(self.names), axis=0)
        for i, name in enumerate(self.names):
            parent = self.parents[i]
            if parent < 0:
                continue
            rotation = turns[parent]
            end[i] = end[parent] + rotation @ (rest[i] - rest[parent])
            side = name[-1]
            sign = 1 if side == "L" else -1
            limb = name.split(".")[0]
            goals = {
                "upperarm01": ("lowerarm01", [0.145 * sign, -1, -0.09]),
                "lowerarm01": ("wrist", [0.005 * sign, -1, 0.245]),
                "wrist": ("finger3-1", [-0.055 * sign, -1, 0.107]),
                "upperleg01": ("lowerleg01", [0.018 * sign, -1, 0.082]),
                "lowerleg01": ("foot", [0.047 * sign, -1, -0.084]),
            }
            if limb in goals:
                target, direction = goals[limb]
                rotation = aim(
                    self.joint(body, target + "." + side) - rest[i], np.array(direction, float)
                )
            elif limb == "foot":
                rotation = Rotation.from_euler("y", 5 * sign, degrees=True).as_matrix()
            elif limb.startswith("finger") and limb[6] != "1":
                rotation = Rotation.from_euler("z", -8 * sign, degrees=True).as_matrix() @ rotation
            turns[i] = rotation
        translation = end - np.einsum("nij,nj->ni", turns, rest)
        return end, np.concatenate((turns, translation[:, :, None]), axis=2)

    def fit(self, body, folder):
        obj, uv, faces, texcoords = geometry(self.src[folder + ".obj"])
        proxy, scales, offsets, hidden = binding(self.src[folder + ".mhclo"], len(self.base))
        scale = np.ones(3)
        for j, (a, b, d) in scales.items():
            scale[j] = abs(body[a, j] - body[b, j]) / d
        points = proxy @ body + offsets * scale
        if points.shape != obj.shape:
            raise ValueError(f"Binding mismatch: {folder}")
        weights = np.clip(proxy @ self.weights, 0.0, 1.0)
        return points, faces, uv, texcoords, weights, proxy, hidden


class Costume:
    """One actor. Fitting and expressions share the same source vertex indices."""

    def __init__(self, rig: Rig, look: Look, slot: int):
        self.rig = rig
        self.look = look
        self.slot = slot
        self.body = rig.human(look)
        self.joints, self.transform = rig.posture(self.body)
        self.bone = rig.names.index
        self.hidden = set()

    def style_hair(self, points, weights, faces, texcoords):
        head = self.joints[self.bone("head")]
        if self.slot == 5:
            points = head + (points - head) * [0.89, 0.94, 0.90]
        if self.slot == 10:
            points[:, 1] = np.where(
                points[:, 1] < head[1], head[1] + (points[:, 1] - head[1]) * 0.74, points[:, 1]
            )
        if self.slot in (0, 10, 4):
            # Pull the front of the fringe up and clear of the eyes.
            origin = self.joints[self.bone("eye.L")]
            x = points[:, 0]
            y = points[:, 1] - origin[1]
            z = points[:, 2] - origin[2]
            front = np.clip((z + 0.45) / 0.62, 0, 1)
            width = np.exp(-(((x + 0.17) / 0.59) ** 4))
            rise = np.exp(-(((y + 0.36) / 0.93) ** 4)) * front * width
            lift = {0: 1, 10: 1.14, 4: 0.35}[self.slot]
            points[:, 0] -= rise * 0.29 * lift
            points[:, 1] += rise * 0.88 * lift
            points[:, 2] -= rise * 0.105 * lift
            if self.slot == 10:
                points[:, 0] *= -1
                faces = faces[:, ::-1]
                texcoords = texcoords[:, ::-1]
        if self.slot == 6:
            # The lower ends of long hair rest against the shoulders.
            mix = np.clip((head[1] - 0.46 - points[:, 1]) / 1.3, 0, 1)
            weights[:, self.bone("head")] -= mix
            weights[:, self.bone("spine01")] += mix
        return points, faces, texcoords

    def wear(self, kind, category, name, texture):
        root = "data" if kind == "eyes" else "pack"
        points, faces, uv, texcoords, weights, proxy, hidden = self.rig.fit(
            self.body, f"{root}/{category}/{name}/{name}"
        )
        if kind in ("footwear", "outfit"):
            self.hidden.update(hidden)
        if kind == "outfit":
            # Smooth over the two nearest rings for softer cuffs.
            a = faces.ravel()
            b = np.roll(faces, 1, axis=1).ravel()
            adj = csr_matrix((np.ones_like(a, dtype=float), (a, b)), shape=(len(weights), len(weights)))
            adj = adj + adj.T
            for _ in range(2):
                weights = weights * 0.6 + adj @ weights / np.maximum(np.asarray(adj.sum(1)), 1.0) * 0.4
        elif kind in ("eyes", "footwear"):
            weights.fill(0)
            joint = "foot" if kind == "footwear" else "eye"
            for side, mask in (("L", points[:, 0] >= 0), ("R", points[:, 0] < 0)):
                weights[mask, self.bone(joint + "." + side)] = 1
        else:
            weights.fill(0)
            weights[:, self.bone("head")] = 1
        if kind == "hair":
            points, faces, texcoords = self.style_hair(points, weights, faces, texcoords)
        if kind == "brows":
            points[:, 2] += 0.005
            band = np.clip((0.44 - np.abs(points[:, 0])) / 0.33, 0, 1)
            points[:, 1] += band * (0.038 if self.look.frame == "male" else 0.004)
        if kind == "footwear" and self.slot in (1, 2, 3, 4, 5, 7, 8, 9, 11):
            # Limit the sock cuff under trousers.
            foot = self.rig.joint(self.body, "foot.L")
            keep = points[faces][:, :, 1].mean(1) < foot[1] + 0.26
            faces, texcoords = faces[keep], texcoords[keep]
        if kind == "teeth":
            jaw = self.rig.joint(self.body, "jaw")
            keep = (np.abs(points[faces][:, :, 0]).mean(1) < 0.315) & (
                points[faces][:, :, 2].mean(1) > jaw[2] + 0.3
            )
            faces, texcoords = faces[keep], texcoords[keep]
        return self.part(kind, texture, points, faces, uv, texcoords, weights, proxy)

    def exposed_skin(self):
        # Emit only the areas exposed by the fitted outfit. The corresponding
        # texture is masked later with the union of these actors' surviving UVs.
        base, faces = self.rig.base, self.rig.faces
        cloak = np.zeros(len(base), bool)
        cloak[list(self.hidden)] = True
        valid = (base[:, 1] > 4.96) | (np.abs(base[:, 0]) > 2.30) | (base[:, 1] < -2.72)
        if self.slot in (2, 3, 4, 5, 8):
            # Keep some overlap under short sleeves when the shoulder turns.
            arms = [self.bone(n + "." + s) for s in ("L", "R") for n in ("lowerarm01", "upperarm01")]
            sleeve = (self.rig.weights[:, arms].sum(1) > 0.68) & (abs(base[:, 0]) > 1.98)
            cloak[sleeve] = False
            valid[sleeve] = True
        keep = (~np.all(cloak[faces], axis=1)) & np.all(valid[faces], axis=1)
        return self.part(
            "skin",
            "face_" + self.look.skin,
            self.body,
            faces[keep],
            self.rig.uv,
            self.rig.texcoords[keep],
            self.rig.weights,
        )

    def part(self, kind, texture, points, faces, uv, texcoords, weights, proxy=None):
        # Four bone indices per vertex, as consumed by THREE.SkinnedMesh.
        bones = np.argsort(-weights, axis=1)[:, :4]
        mix = np.take_along_axis(weights, bones, axis=1)
        mix[mix.sum(1) < 1e-5, 0] = 1
        mix /= mix.sum(1, keepdims=True)
        local = np.einsum("nk,nkij->nij", mix, self.transform[bones])
        posed = np.einsum("nij,nj->ni", local[:, :, :3], points) + local[:, :, 3]
        normal = normals(posed, faces)
        # Split at UV seams only after smoothing normals across them.
        pairs, index = np.unique(
            np.stack([faces.ravel(), texcoords.ravel()], axis=1), axis=0, return_inverse=True
        )
        vi = pairs[:, 0]
        adjusted = uv[pairs[:, 1]]
        morphs = {}
        for name, delta in self.rig.expressions.items():
            if kind == "skin":
                morphs[name] = delta[vi].copy()
            elif kind == "brows" or (kind == "teeth" and name == "talk"):
                morphs[name] = (proxy @ delta)[vi]
            elif kind == "lashes" and name == "blink":
                # Lash cards trail the moving lid.
                coords = self.body[np.asarray(proxy.argmax(axis=1)).ravel()]
                center = self.joints[self.bone("eye.L"), 1]
                t = np.clip((coords[:, 1] - center + 0.02) / 0.06, 0, 1)
                offset = np.zeros_like(points)
                offset[:, 1] = -t * 0.084 + (1 - t) * 0.010
                offset[:, 2] = -0.003
                morphs[name] = offset[vi]
        return Part(
            kind, texture, posed[vi], normal[vi], adjusted, index.ravel(), bones[vi], mix[vi], morphs
        )

    def assemble(self):
        p = self.look
        parts = [
            self.wear("footwear", "clothes", p.shoes, p.shoes),
            self.wear("outfit", "clothes", p.outfit, p.outfit),
            self.wear("eyes", "eyes", "high-poly", p.iris + "_eye"),
            self.wear("hair", "hair", p.hair, p.hair),
            self.wear("teeth", "teeth", "teeth_base", ""),
            self.wear("brows", "eyebrows", p.brows, p.brows),
            self.wear("lashes", "eyelashes", "eyelashes01", "eyelashes01"),
            self.exposed_skin(),
        ]
        floor = parts[0].points[:, 1].min()
        scale = p.height / (self.body[self.rig.faces.ravel(), 1].max() - floor)
        off = np.array([0, -floor, -self.joints[self.bone("foot.L"), 2]])
        return (self.joints + off) * scale, parts, off, scale


def occlusion(pos, normal, hair):
    # Bake short-range shadows from skin folds and hair with a 37 mm radius.
    distance, neighbor = cKDTree(pos).query(pos, 32, distance_upper_bound=0.037)
    neighbor[neighbor >= len(pos)] = 0
    ray = unit(pos[neighbor] - pos[:, None, :])
    shadow = np.maximum(0.0, (ray * normal[:, None, :]).sum(-1) - 0.06) * np.maximum(
        0.0, 1.0 - distance / 0.037
    )
    value = np.maximum(0.43, 1.0 - np.sum(shadow, axis=1) * 0.14)
    gap = cKDTree(hair).query(pos)[0]
    return value * np.minimum(1, 0.82 + 5.8 * gap)


def byte(vector):
    return np.asarray(np.clip(np.rint(vector), 0, 255), dtype="uint8")


def mesh(rig: Rig, look: Look, slot: int, textures, masks):
    """Encode the v1 .mesh stream consumed in world/rig.ts."""
    joints, parts, off, scale = Costume(rig, look, slot).assemble()
    header = {"version": 1, "groups": [], "joints": [], "n": 0, "morphs": {}}
    for name, parent, pos in zip(rig.names, rig.parents, joints, strict=True):
        header["joints"].append([name, parent, *pos.round(6).tolist()])
    vertex, nindices = 0, 0
    geometry_streams, indices = [], []
    morphs = {name: [] for name in rig.expressions}
    for p in parts:
        pos = (p.points + off) * scale
        if p.texture:
            textures[p.texture] = p.kind
        if p.kind == "skin":
            masks.setdefault(p.texture, []).append(p.uv[p.indices.reshape(-1, 3)])
        header["groups"].append(
            {"kind": p.kind, "map": p.texture, "start": nindices, "count": len(p.indices)}
        )
        # The decoder expects tightly packed planes in this exact order.
        weights = byte(p.weights * 255)
        weights[:, 0] = weights[:, 0].astype(int) + 255 - weights.astype(int).sum(1)
        ao = np.ones(len(pos))
        if p.kind == "skin":
            hair = next(sub for sub in parts if sub.kind == "hair")
            ao = occlusion(pos, p.normals, (hair.points + off) * scale)
        geometry_streams.append(
            [
                np.rint(pos * POSITION_SCALE).astype("<i2"),
                np.rint(np.clip(p.uv, 0, 1) * 65535).astype("<u2"),
                np.rint(p.normals * 127).astype("i1"),
                byte(ao * 255)[:, None],
                byte(p.bones),
                weights,
            ]
        )
        indices.append(p.indices + vertex)
        for name, delta in p.morphs.items():
            ds = np.rint(delta * scale * MORPH_SCALE)
            keep = np.any(abs(ds) > 0.5, axis=1)
            if np.any(keep):
                morphs[name].append(np.column_stack([np.flatnonzero(keep) + vertex, ds[keep]]))
        vertex += len(pos)
        nindices += len(p.indices)
    if vertex >= 65536:
        raise ValueError(f"Cast slot {slot} no longer fits the v1 index format")
    header["n"] = vertex
    header["indices"] = nindices
    body = b"".join(np.concatenate(col).tobytes() for col in zip(*geometry_streams, strict=True))
    body += np.concatenate(indices).astype("<u2").tobytes()
    for name, arrays in morphs.items():
        data = np.concatenate(arrays)
        header["morphs"][name] = len(data)
        body += data.astype("<i2").tobytes()
    head = json.dumps(header, separators=(",", ":")).encode()
    head += b" " * (len(head) % 2)
    raw = struct.pack("<I", len(head)) + head + body
    return gzip.compress(raw, compresslevel=7, mtime=0)


def masked_texture(source: Path, triangles: list[np.ndarray], scratch: Path):
    """Clip the 2048² atlas to the dressed surfaces, with a four-pixel UV gutter."""
    uv = np.unique(np.concatenate(triangles), axis=0)
    pixels = np.rint((uv * [1, -1] + [0, 1]) * 2048).astype(int)
    with (scratch / "faces.mvg").open("w") as instructions:
        instructions.write("fill white stroke white stroke-width 8 stroke-linejoin round\n")
        for a, b, c in pixels:
            instructions.write(f"polygon {a[0]},{a[1]} {b[0]},{b[1]} {c[0]},{c[1]}\n")
    path = scratch / "surface.png"
    subprocess.run(
        [
            "magick",
            str(source),
            "(",
            "-size",
            "2048x2048",
            "xc:black",
            "+antialias",
            "-draw",
            "@faces.mvg",
            ")",
            "-compose",
            "Multiply",
            "-composite",
            str(path),
        ],
        cwd=scratch,
        env={**os.environ, "MAGICK_TEMPORARY_PATH": str(scratch)},
        check=True,
    )
    return path


def compile_cast(src: Sources, output: Path):
    # Rebuild all slots together. A shared atlas must include the visible
    # triangles of every person using it, even under different sleeve lengths.
    profiles = [Look(**item) for item in json.loads((HERE / "cast.json").read_text())]
    rig = Rig(src)
    textures, masks = {}, {}
    output.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(dir=output, prefix=".loom-") as temp:
        scratch = Path(temp)
        for slot, look in enumerate(profiles):
            packed = mesh(rig, look, slot, textures, masks)
            (scratch / f"{slot}.mesh").write_bytes(packed)
        for name, kind in textures.items():
            source = src.textures[name]
            if kind == "skin":
                source = masked_texture(source, masks[name], scratch)
            quality = "88" if kind in ("eyes", "skin", "brows") else "80"
            subprocess.run(
                [
                    "cwebp",
                    "-quiet",
                    "-mt",
                    "-q",
                    quality,
                    "-resize",
                    str(TEXTURE_WIDTH[kind]),
                    "0",
                    str(source),
                    "-o",
                    str(scratch / (name + ".webp")),
                ],
                cwd=scratch,
                check=True,
            )
        # Do not publish intermediate masks or an incomplete roster.
        for item in scratch.iterdir():
            if item.suffix in (".mesh", ".webp"):
                item.rename(output / item.name)
    print(f"Compiled {len(profiles)} dressed rigs and {len(textures)} WebP textures.")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument(
        "--data", required=True, type=Path, help="The pinned MakeHuman makehuman/data directory"
    )
    cli.add_argument("--pack", required=True, type=Path, help="Unpacked makehuman_system_assets_cc0 root")
    cli.add_argument("--out", required=True, type=Path, help="New or empty build directory for the cast")
    args = cli.parse_args()
    out = args.out.resolve()
    if out.exists() and (not out.is_dir() or any(out.iterdir())):
        cli.error("Choose a new or empty --out directory. No existing asset will be replaced.")
    if out.is_relative_to(args.data.resolve()) or out.is_relative_to(args.pack.resolve()):
        cli.error("The build directory must be outside both source directories.")
    for tool in ("magick", "cwebp"):
        if not shutil.which(tool):
            cli.error(f"Required local tool not found: {tool}")
    try:
        compile_cast(Sources(args.data, args.pack), out)
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        cli.error(str(error))


if __name__ == "__main__":
    main()
