"""Export the playable campus from the supplied Blender scene.

blender -b 'Can Tho International Airport - 2026.blend' -P tools/export-airport.py
"""

from collections import defaultdict
from gzip import GzipFile
from math import floor, hypot
from pathlib import Path
import re
from struct import Struct

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
LAYERS = re.findall(r"'([A-Z0-9]+)'", (ROOT / 'src/layers.js').read_text().split('export const LN = [')[1].split('];')[0])
VERTEX = Struct('<4h4b2h8B')  # Matches src/mesh.js.
CHUNK = Struct('<ffHHII')
TRIANGLE = Struct('<3I')


def style(material):
    name = material.name
    shader = next(n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    def srgb(value):
        return round(255 * (12.92 * value if value <= .00313 else 1.055 * value ** (1 / 2.4) - .055))
    rgb = tuple(srgb(c) for c in shader.inputs['Base Color'].default_value[:3])
    layer, flags, glow = 'WHITE', 0, 0
    if 'granite • 840' in name:
        layer, flags = 'MARBLE', 128
    elif 'glazing' in name or 'pool' in name:
        layer, flags = 'BANKGLASS', 128
    elif name == 'Asphalt':
        layer, flags, rgb = 'ASPHALT', 33, (127, 134, 137)
    elif 'pavers' in name:
        layer, flags = 'PAVE', 32
    elif name == 'Mekong grass':
        layer = 'GRASS'
    elif 'bark' in name:
        layer = 'BARK'
    elif shader.inputs['Metallic'].default_value >= .5:
        layer, flags = 'METAL', 128
    elif shader.inputs['Emission Strength'].default_value > .5:
        flags, glow = 4, 180
    return (*rgb, 255, LAYERS.index(layer), flags, glow, 0)


def clip(poly, axis, edge, keep):
    result = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        da, db = (a[axis] - edge) * keep, (b[axis] - edge) * keep
        if da >= 0:
            result.append(a)
        if (da >= 0) != (db >= 0):
            result.append(a.lerp(b, da / (da - db)))
    return result


def around_door(poly, left, right, top):
    # Keep the curtain wall and mullions around the playable door opening.
    yield clip(poly, 0, left, -1)
    yield clip(poly, 0, right, 1)
    yield clip(clip(clip(poly, 0, left, 1), 0, right, -1), 2, top, 1)


def geometry(obj, group, depsgraph, chunks, paints):
    name = obj.name
    if name.startswith(('Grass airfield base', 'Public road •', 'Road center markings')):
        return
    if group == 2 and not name.startswith(('Airside service road', 'Airside road markings', 'Airside road edge lines')):
        return  # The city map supplies the surveyed runway, apron and taxiways.
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    if not mesh:
        return
    mesh.calc_loop_triangles()
    matrix = evaluated.matrix_world
    normals = matrix.to_3x3().inverted().transposed()
    verts = [matrix @ v.co for v in mesh.vertices]
    for tri in mesh.loop_triangles:
        poly = [verts[i] for i in tri.vertices]
        center = sum(poly, Vector()) / 3
        if name.startswith(('Sliding door glazing', 'Frosted band on door')) and (
                -33.15 < center.x < -30.74 or 30.85 < center.x < 33.16):
            continue  # Open the middle sliding leaf on both levels.
        pieces = [poly]
        if 'Landside' in name and ('curtain wall' in name or 'upper spider glass' in name) and center.y < -42.9:
            top = 8.69 if 'upper' in name else 3.19
            for left, right in [(-35.73, -28.26), (28.26, 35.73)]:
                pieces = [p for piece in pieces for p in around_door(piece, left, right, top) if len(p) >= 3]
        material = mesh.materials[tri.material_index]
        paint = paints[material.name]
        flat = (normals @ tri.normal).normalized()
        smooth = mesh.polygons[tri.polygon_index].use_smooth and len(pieces) == 1 and pieces[0] is poly
        chunk = chunks[(group, floor(center.x / 64), floor(center.y / 64))]
        for piece in pieces:
            for i in range(1, len(piece) - 1):
                indices = (0, i, i + 1)
                verts_out = [piece[j] for j in indices]
                if (verts_out[1] - verts_out[0]).cross(verts_out[2] - verts_out[0]).length_squared < 1e-13:
                    continue
                ns = [(normals @ mesh.corner_normals[tri.loops[j]].vector).normalized() for j in indices] if smooth else [flat] * 3
                chunk.append((verts_out, ns, paint))
    evaluated.to_mesh_clear()


def write_chunk(out, group, triangles):
    points = [point for vertices, _, _ in triangles for point in vertices]
    cx, cy = [(min(p[i] for p in points) + max(p[i] for p in points)) / 2 for i in (0, 1)]
    radius = max(hypot(p.x - cx, p.y - cy) for p in points)
    scale = min(512, int(32000 / max(radius, 1)))
    uv_scale = min(154, int(32000 / max(radius, 1)))
    vertices, seen, indices = bytearray(), {}, bytearray()
    for points, normals, paint in triangles:
        triangle = []
        for p, n in zip(points, normals):
            x, y = p.x - cx, p.y - cy
            ux, uy = (x, y) if abs(n.z) >= .55 else (x if abs(n.y) > abs(n.x) else y, p.z)
            vertex = VERTEX.pack(round(x * scale), round((p.z + .12) * scale), round(y * scale), 0,
                                 *[round(v * 127) for v in (n.x, n.z, n.y)], 0,
                                 round(ux * uv_scale), round(uy * uv_scale), *paint)
            index = seen.get(vertex)
            if index is None:
                index = seen[vertex] = len(seen)
                vertices.extend(vertex)
            triangle.append(index)
        indices.extend(TRIANGLE.pack(*triangle))
    out.write(CHUNK.pack(cx, cy, scale, group, len(seen), len(indices) // 4))
    out.write(vertices)
    out.write(indices)


def main():
    chunks = defaultdict(list)
    for obj in bpy.context.scene.objects:
        if obj.type == 'FONT':
            obj.data.resolution_u = 4
            obj.data.bevel_depth = 0
            if not obj.name.startswith('Facade letters'):
                obj.data.extrude = 0
        elif obj.name.startswith(('Parking shade trees • Foliage', 'Perimeter trees • Foliage')):
            modifier = obj.modifiers.new(name='Game foliage', type='DECIMATE')
            modifier.ratio = .12
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    paints = {m.name: style(m) for m in bpy.data.materials if m.node_tree}
    for collection in sorted(bpy.data.collections, key=lambda c: c.name):
        if not collection.name[:2].isdigit():
            continue
        group = int(collection.name[:2])
        if not 1 <= group <= 12:
            continue
        for obj in collection.objects:
            if obj.type in {'MESH', 'CURVE', 'FONT'} and not obj.hide_render:
                geometry(obj, group, depsgraph, chunks, paints)
    path = ROOT / 'data/airport.gz'
    with GzipFile(filename='', fileobj=path.open('wb'), mode='wb', compresslevel=9, mtime=0) as out:
        out.write(Struct('<4sI').pack(b'VCT1', len(chunks)))
        for (group, _, _), triangles in sorted(chunks.items()):
            write_chunk(out, group, triangles)
    print(f'{path.name}: {len(chunks)} chunks, {sum(map(len, chunks.values())):,} triangles, {path.stat().st_size:,} bytes')


main()
