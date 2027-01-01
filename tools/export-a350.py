"""Run in Blender with Vietnam Airlines A350-900.blend open.

From the project directory:
blender -b "Vietnam Airlines A350-900.blend" -P tools/export-a350.py
"""

import gzip
from pathlib import Path
from struct import Struct

import bmesh
import bpy
from mathutils.bvhtree import BVHTree


SOURCE = 'VIETNAM AIRLINES | A350-900'
OUTPUT = Path(__file__).resolve().parents[1] / 'data' / 'a350.gz'
GAME_SCALE = 44.5 / 66.8
POSITION_SCALE = 1200
VERTEX = Struct('<4h4b2h8B')  # Matches src/mesh.js and Renderer.attr().
INDEX = Struct('<3H')
LOD_HEADER = Struct('<IIhh')
FUSELAGE = 'A350-900 | Continuous double-curvature fuselage'
FIN = 'Vertical stabilizer | Sculpted fin'
NACELLES = ('Port Trent XWB | Sculpted nacelle & open inlet',
            'Starboard Trent XWB | Sculpted nacelle & open inlet')
DECAL_SURFACES = (FUSELAGE, FIN, *NACELLES)


def srgb_byte(value):
    value = max(0.0, min(value, 1.0))
    return round(255 * (12.92 * value if value <= .0031308 else 1.055 * value ** (1 / 2.4) - .055))


def vertex_style(material):
    shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    color = tuple(srgb_byte(c) for c in shader.inputs['Base Color'].default_value[:3])
    if shader.inputs['Emission Strength'].default_value > .5:
        return color, 4, 155  # F.SIGN
    shiny = shader.inputs['Metallic'].default_value >= .65
    return color, 128 if shiny else 0, 0  # F.SHINY


def include(obj, lod):
    name = obj.name.lower()
    if 'tread' in name or 'static wick' in name:
        return False
    if lod and any(part in name for part in ('access seam', 'air data probe', 'probe stem', 'brake lines')):
        return False
    if lod == 2 and any(part in name for part in (
        'latches and captions', 'window surrounds', 'door seals', 'observation window',
        'a350 model designation', 'registration', 'cargo door', 'hinge', 'rudder seal',
        'flap lines', 'fan blades', 'spinner spiral', 'core nozzle band',
        'radome paint seam', 'taxi light', 'beacon', 'strobe',
    )):
        return False
    return True


def is_decal(obj):
    name = obj.name
    return obj.type == 'MESH' and any(part in name for part in (
        'lotus', 'wordmark', 'Registration', 'designation', 'Vietnam flag', 'window',
        'Windshield', 'windshield', 'latches and captions',
    ))


def simplify(mesh, lod):
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        bmesh.ops.dissolve_limit(
            bm, angle_limit=(.020, .035, .060)[lod],
            verts=list(bm.verts), edges=list(bm.edges),
            delimit={'MATERIAL'},
        )
        bm.normal_update()
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()


def fuselage_lod(source, lod):
    # The source cross-sections share these five paint bands. Keep their edges
    # as the gold pinstripe is narrower than the surrounding faces.
    bands = (34, 2, 48, 2, 34)
    counts = ((24, 1, 34, 1, 24), (17, 1, 26, 1, 17), (12, 1, 18, 1, 12))[lod]
    ring_size = sum(bands)
    if len(source.vertices) % ring_size:
        raise ValueError('Unexpected A350 fuselage cross-sections')
    samples, paint, start = [], [], 0
    for width, count, material in zip(bands, counts, (0, 1, 2, 1, 0)):
        samples.extend(start + round(width * i / count) for i in range(count))
        paint.extend([material] * count)
        start += width
    rings = [[source.vertices[row + i].co.copy() for i in samples]
             for row in range(0, len(source.vertices), ring_size)]
    length = len(rings)
    if not all(a[0].x < b[0].x for a, b in zip(rings, rings[1:])):
        raise ValueError('A350 fuselage cross-sections are out of order')
    keep = {0, length - 1}
    tolerance_squared = (.008, .019, .039)[lod] ** 2
    pending = [(0, length - 1)]
    while pending:
        first, last = pending.pop()
        a, b = rings[first], rings[last]
        span = b[0].x - a[0].x
        worst, split = tolerance_squared, None
        for i in range(first + 1, last):
            ring = rings[i]
            factor = (ring[0].x - a[0].x) / span
            error = max((p - u.lerp(v, factor)).length_squared for p, u, v in zip(ring, a, b))
            if error > worst:
                worst, split = error, i
        if split is not None:
            keep.add(split)
            pending.extend(((first, split), (split, last)))
    ring_count, sides = len(keep), len(samples)
    vertices = [p for i in sorted(keep) for p in rings[i]]
    faces = [(j*sides+i, j*sides+(i+1)%sides, (j+1)*sides+(i+1)%sides, (j+1)*sides+i)
             for j in range(ring_count-1) for i in range(sides)]
    faces.extend((tuple(range(sides-1, -1, -1)), tuple(range(len(vertices)-sides, len(vertices)))))
    mesh = bpy.data.meshes.new('A350 simplified fuselage')
    mesh.from_pydata(vertices, [], faces)
    for material in source.materials:
        mesh.materials.append(material)
    for face, material in zip(mesh.polygons, paint * (ring_count-1) + [0, 0]):
        face.material_index = material
        face.use_smooth = len(face.vertices) == 4
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()
    return mesh


def decal_mesh(source, name):
    # Each painted shape in the source was tessellated on a plane, then
    # recursively split before projection onto the high-resolution surface.
    # Recover the parent triangles without dissolving the lettering outlines.
    if 'Black wraparound' in name:
        level = 5
    elif 'Windshield panes' in name:
        level = 4
    elif any(part in name for part in ('Cabin windows', 'cabin window surrounds', 'latches and captions')):
        level = 1
    else:
        level = 2
    block = 4 ** level
    stride = (block - 1) // 3
    if len(source.vertices) != len(source.polygons) * 3 or len(source.polygons) % block:
        raise ValueError(f'Unexpected tessellation in {name}')
    points, faces, lookup = [], [], {}
    for first in range(0, len(source.polygons), block):
        src = (3*first, 3*(first+stride)+1, 3*(first+2*stride)+2)
        face = []
        for idx in src:
            point = tuple(source.vertices[idx].co)
            if point not in lookup:
                lookup[point] = len(points)
                points.append(point)
            face.append(lookup[point])
        if source.polygons[first].vertices[1] == first*3+2:
            face.reverse()
        faces.append(face)
    mesh = bpy.data.meshes.new('A350 projected graphic')
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(source.materials[0])
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.update()
    return mesh


def triangle_budget(obj, lod):
    name = obj.name
    if 'Swept supercritical' in name:
        return (2500, 1050, 430)[lod]
    if 'open inlet' in name:
        return (1300, 820, 380)[lod]
    if 'stabilizer' in name or 'Blended pylon' in name or 'Sculpted belly' in name:
        return (780, 430, 200)[lod]
    if 'fan blades' in name:
        return (570, 350, 160)[lod]
    if 'wordmark' in name:
        return (1000, 600, 350)[lod]
    if 'Registration' in name or 'designation' in name:
        return (420, 210, 130)[lod]
    if 'lotus' in name:
        return (380, 260, 190)[lod]
    if 'Cabin windows' in name or 'cabin window surrounds' in name:
        return (1380, 930, 650)[lod]
    if is_decal(obj):
        return float('inf')  # Preserve the proportions of small markings.
    if obj.type == 'CURVE':
        return (380, 175, 75)[lod]
    if obj.name.startswith(('Nose gear', 'Port main', 'Starboard main')):
        if name.endswith(' | Tire'):
            return (170, 100, 60)[lod]
        return (110, 65, 40)[lod]
    return (165, 90, 45)[lod]


def decal_surface(name, surfaces):
    if 'tail |' in name:
        return surfaces[FIN], .027
    if 'engine |' in name:
        target = NACELLES[1] if name.startswith('Starboard') else NACELLES[0]
        return surfaces[target], .027
    overlaid = ('Windshield panes', 'Cabin windows', 'flag star', 'latches')
    return surfaces[FUSELAGE], .048 if any(part in name for part in overlaid) else .022


def split_decal(corners, max_edge_squared):
    edges = [(corners[i][0] - corners[(i+1)%3][0]).length_squared for i in range(3)]
    longest = max(range(3), key=edges.__getitem__)
    if edges[longest] <= max_edge_squared:
        yield corners
        return
    a, b, c = (corners[(longest+i)%3] for i in range(3))
    mid = ((a[0]+b[0])*.5, (a[1]+b[1]).normalized())
    yield from split_decal((a, mid, c), max_edge_squared)
    yield from split_decal((mid, b, c), max_edge_squared)


def add_mesh(obj, mesh, receiver, vertices, indices, vertex_map):
    mesh.calc_loop_triangles()
    normals = mesh.corner_normals
    materials = [vertex_style(mat) for mat in mesh.materials]
    matrix = obj.matrix_world.copy()
    normal_matrix = matrix.to_3x3().inverted().transposed()
    mirrored = matrix.to_3x3().determinant() < 0
    positions = [matrix @ v.co for v in mesh.vertices]
    projected = {}

    def vertex(point, normal):
        if receiver:
            loc, surface_normal, _, _ = receiver[0].find_nearest(point)
            if surface_normal.dot(normal) < 0:
                surface_normal.negate()
            point = loc + surface_normal * receiver[1]
        x, y, z = point
        # Blender's nose points along -X, with Z up. The game uses +Z and Y up.
        pos = tuple(round(p * GAME_SCALE * POSITION_SCALE) for p in (-y, max(z, 0), -x))
        nx, ny, nz = normal
        return pos, tuple(round(n * 127) for n in (-ny, nz, -nx))

    for tri in mesh.loop_triangles:
        color, flags, glow = materials[tri.material_index]
        corners = [(positions[mesh.loops[loop].vertex_index],
                    (normal_matrix @ normals[loop].vector).normalized()) for loop in tri.loops]
        for piece in split_decal(corners, .31 ** 2) if receiver else (corners,):
            keys = []
            for point, normal in piece:
                corner = (*point, *normal)
                if corner not in projected:
                    projected[corner] = vertex(point, normal)
                pos, nrm = projected[corner]
                keys.append((pos, nrm, color, flags, glow))
            if len({key[0] for key in keys}) < 3:
                continue
            face = []
            for key in keys:
                if key not in vertex_map:
                    index = vertex_map[key] = len(vertices) // VERTEX.size
                    if index >= 65535:
                        raise ValueError(f'{obj.name}: aircraft LOD exceeds the 16-bit index budget')
                    pos, nrm, color, flags, glow = key
                    vertices.extend(VERTEX.pack(*pos, 0, *nrm, 0, 128, 128,
                                                *color, 255, 0, flags, glow, 0))
                face.append(vertex_map[key])
            if mirrored:
                face.reverse()
            indices.extend(INDEX.pack(*face))


def bake_lod(sources, stage, lod):
    vertices, indices, vertex_map = bytearray(), bytearray(), {}
    surfaces = {}
    for obj in sources:
        if not include(obj, lod):
            continue
        depsgraph = bpy.context.evaluated_depsgraph_get()
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
        decal = is_decal(obj)
        if decal:
            original = mesh
            mesh = decal_mesh(original, obj.name)
            bpy.data.meshes.remove(original)
        if obj.name == FUSELAGE:
            original = mesh
            mesh = fuselage_lod(original, lod)
            bpy.data.meshes.remove(original)
        temporary = bpy.data.objects.new('A350 export mesh', mesh)
        stage.objects.link(temporary)
        try:
            if obj.name != FUSELAGE and not decal:
                simplify(mesh, lod)
            mesh.calc_loop_triangles()
            triangles = len(mesh.loop_triangles)
            budget = triangle_budget(obj, lod)
            if obj.name != FUSELAGE and triangles > budget:
                decimate = temporary.modifiers.new('Game triangle budget', 'DECIMATE')
                decimate.ratio = budget / triangles
            bpy.context.view_layer.update()
            evaluated = temporary.evaluated_get(bpy.context.evaluated_depsgraph_get())
            simplified = evaluated.to_mesh()
            try:
                if obj.name in DECAL_SURFACES:
                    world = [obj.matrix_world @ v.co for v in simplified.vertices]
                    surfaces[obj.name] = BVHTree.FromPolygons(world, [p.vertices[:] for p in simplified.polygons])
                receiver = decal_surface(obj.name, surfaces) if decal else None
                add_mesh(obj, simplified, receiver, vertices, indices, vertex_map)
            finally:
                evaluated.to_mesh_clear()
        finally:
            bpy.data.objects.remove(temporary, do_unlink=True)
            bpy.data.meshes.remove(mesh)
    nv, ni = len(vertices) // VERTEX.size, len(indices) // 2
    heights = [pos[1] for pos, *_ in vertex_map]
    print(f'A350 LOD {lod}: {nv:,} vertices, {ni // 3:,} triangles')
    return LOD_HEADER.pack(nv, ni, min(heights), max(heights)) + vertices + indices


def export():
    source = bpy.data.collections[SOURCE]
    sources = sorted((obj for obj in source.all_objects if obj.type in {'MESH', 'CURVE'}), key=is_decal)
    stage = bpy.data.collections.new('A350 temporary export')
    bpy.context.scene.collection.children.link(stage)
    try:
        header = Struct('<4sHH').pack(b'A350', POSITION_SCALE, 3)
        data = header + b''.join(bake_lod(sources, stage, lod) for lod in range(3))
    finally:
        bpy.data.collections.remove(stage)
    temp = OUTPUT.with_suffix('.tmp')
    temp.write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
    temp.replace(OUTPUT)
    print(f'Wrote {OUTPUT} ({OUTPUT.stat().st_size:,} bytes)')


if __name__ == '__main__':
    export()
