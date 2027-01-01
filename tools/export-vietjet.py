"""Export the Blender A321neo collections to the game's packed aircraft format.

blender -b 'Vietjet Air A321neo.blend' -P tools/export-vietjet.py
"""

import gzip
from pathlib import Path
from struct import Struct

import bpy

OUTPUT = Path(__file__).resolve().parents[1] / 'data/vietjet.gz'
POSITION_SCALE = 1250
VERTEX = Struct('<4h4b2h8B')
TRIANGLE = Struct('<3H')


def style(material):
    shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')

    def srgb(value):
        return round(255 * (12.92 * value if value <= .0031308 else 1.055 * value ** (1 / 2.4) - .055))

    rgb = tuple(srgb(value) for value in shader.inputs['Base Color'].default_value[:3])
    if shader.inputs['Emission Strength'].default_value > .5:
        return (*rgb, 255, 0, 4, 180, 0)
    shiny = shader.inputs['Roughness'].default_value < .55
    return (*rgb, 255, 0, 128 if shiny else 0, 0, 0)


def game_axes(vec):
    return -vec.y, vec.z, -vec.x


def export_lod(collection):
    vertices, indices, seen = bytearray(), bytearray(), {}
    heights = []
    for obj in sorted(collection.all_objects, key=lambda obj: obj.name):
        if obj.type != 'MESH':
            continue
        mesh = obj.data
        mesh.calc_loop_triangles()
        matrix = obj.matrix_world
        normals = matrix.to_3x3().inverted().transposed()
        mirrored = matrix.to_3x3().determinant() < 0
        paints = [style(material) for material in mesh.materials]
        positions = [tuple(round(value * POSITION_SCALE) for value in game_axes(matrix @ v.co))
                     for v in mesh.vertices]
        corner_normals = mesh.corner_normals
        for tri in mesh.loop_triangles:
            face = []
            for loop in reversed(tri.loops) if mirrored else tri.loops:
                pos = positions[mesh.loops[loop].vertex_index]
                normal = (normals @ corner_normals[loop].vector).normalized()
                packed = VERTEX.pack(*pos, 0, *(round(value * 127) for value in game_axes(normal)),
                                     0, 128, 128, *paints[tri.material_index])
                if packed not in seen:
                    if len(seen) >= 65535:
                        raise ValueError(f'{collection.name} exceeds the 16-bit vertex budget')
                    seen[packed] = len(seen)
                    heights.append(pos[1])
                    vertices.extend(packed)
                face.append(seen[packed])
            if len(set(face)) == 3:
                indices.extend(TRIANGLE.pack(*face))
    print(f'{collection.name}: {len(seen):,} vertices, {len(indices) // TRIANGLE.size:,} triangles')
    header = Struct('<IIhh').pack(len(seen), len(indices) // 2, min(heights), max(heights))
    return header + vertices + indices


def export():
    header = Struct('<4sHH').pack(b'A321', POSITION_SCALE, 3)
    data = header + b''.join(export_lod(bpy.data.collections[f'A321neo LOD {lod}']) for lod in range(3))
    OUTPUT.write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
    print(f'Wrote {OUTPUT} ({OUTPUT.stat().st_size:,} bytes)')


if __name__ == '__main__':
    export()
