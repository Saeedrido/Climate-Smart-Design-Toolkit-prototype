import bpy, os, sys, json

src = sys.argv[sys.argv.index('--') + 1]
dst = sys.argv[sys.argv.index('--') + 2]
stats_path = sys.argv[sys.argv.index('--') + 3]

bpy.ops.wm.read_factory_settings(use_empty=True)

# --- Import based on extension ---
ext = os.path.splitext(src)[1].lower()
if ext == '.fbx':
    bpy.ops.import_scene.fbx(filepath=src, global_scale=1.0, bake_space_transform=True, use_anim=False)
elif ext == '.obj':
    bpy.ops.wm.obj_import(filepath=src)
elif ext == '.gltf' or ext == '.glb':
    bpy.ops.import_scene.gltf(filepath=src)
elif ext == '.ifc':
    try:
        bpy.ops.import_scene.ifc(filepath=src)
    except Exception as exc:
        raise RuntimeError(f'IFC import failed: {exc}')
else:
    raise RuntimeError(f'Unsupported import format: {ext}')

# Some architectural FBX exports contain geometry with zero material definitions.
# Blender's glTF exporter then emits an unshaded white model. Do NOT invent textures or
# materials: assign one plain neutral clay material ONLY when the source has none,
# so the real geometry is readable in 3D while staying honest about missing source materials.
if len(bpy.data.materials) == 0:
    clay = bpy.data.materials.new(name='Source had no materials (neutral preview)')
    clay.use_nodes = True
    bsdf = clay.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (0.78, 0.80, 0.82, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.85
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.data.materials.clear()
            obj.data.materials.append(clay)

# Select all mesh objects for export.
bpy.ops.object.select_all(action='DESELECT')
for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        obj.select_set(True)
if bpy.context.selected_objects:
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]

# --- Stats ---
import mathutils

# Compute original bounding box from imported meshes (before any transform changes)
orig_min = mathutils.Vector((1e18, 1e18, 1e18))
orig_max = mathutils.Vector((-1e18, -1e18, -1e18))
mesh_count = 0
tri_count = 0
for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        mesh_count += 1
        mw = obj.matrix_world
        for v in obj.data.vertices:
            w = mw @ v.co
            orig_min.x = min(orig_min.x, w.x)
            orig_min.y = min(orig_min.y, w.y)
            orig_min.z = min(orig_min.z, w.z)
            orig_max.x = max(orig_max.x, w.x)
            orig_max.y = max(orig_max.y, w.y)
            orig_max.z = max(orig_max.z, w.z)
        try:
            tri_count += len(obj.data.polygons)
        except Exception:
            pass

orig_size = orig_max - orig_min
orig_center = (orig_min + orig_max) / 2
orig_max_dim = max(orig_size.x, orig_size.y, orig_size.z)

mat_count = len(bpy.data.materials)
tex_count = len(bpy.data.images)

# Re-select all mesh objects for export (may have been deselected above)
bpy.ops.object.select_all(action='DESELECT')
for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        obj.select_set(True)
if bpy.context.selected_objects:
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]

# --- Export GLB (optimised for browser rendering) ---
# Draco compression is intentionally disabled: it requires the frontend to ship
# matching Draco decoder files and has caused "GLTFLoader returned no result"
# failures in some environments. Uncompressed GLB is larger but reliably loadable.
bpy.ops.export_scene.gltf(
    filepath=dst,
    export_format='GLB',
    export_copyright='climate-smart-design-toolkit',
    export_materials='EXPORT',
    export_image_format='JPEG',
    export_apply=True,
    export_yup=True,
    export_draco_mesh_compression_enable=False,
    export_extras=False,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
)

# Re-import the exported GLB to verify its bounds (clear original scene first so mesh count isn't doubled)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=dst)
glb_min = mathutils.Vector((1e18, 1e18, 1e18))
glb_max = mathutils.Vector((-1e18, -1e18, -1e18))
glb_mesh_count = 0
for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        glb_mesh_count += 1
        mw = obj.matrix_world
        for v in obj.data.vertices:
            w = mw @ v.co
            glb_min.x = min(glb_min.x, w.x)
            glb_min.y = min(glb_min.y, w.y)
            glb_min.z = min(glb_min.z, w.z)
            glb_max.x = max(glb_max.x, w.x)
            glb_max.y = max(glb_max.y, w.y)
            glb_max.z = max(glb_max.z, w.z)

glb_size = glb_max - glb_min
glb_center = (glb_min + glb_max) / 2
glb_max_dim = max(glb_size.x, glb_size.y, glb_size.z)

stats = {
    'mesh_count': mesh_count,
    'glb_mesh_count': glb_mesh_count,
    'tri_count': tri_count,
    'mat_count': mat_count,
    'tex_count': tex_count,
    'orig_bounds': {
        'min': [round(orig_min.x, 4), round(orig_min.y, 4), round(orig_min.z, 4)],
        'max': [round(orig_max.x, 4), round(orig_max.y, 4), round(orig_max.z, 4)],
        'size': [round(orig_size.x, 4), round(orig_size.y, 4), round(orig_size.z, 4)],
        'center': [round(orig_center.x, 4), round(orig_center.y, 4), round(orig_center.z, 4)],
        'max_dim': round(orig_max_dim, 4),
        'dim_ratios': {
            'x_to_y': round(orig_size.x / max(orig_size.y, 0.0001), 4),
            'x_to_z': round(orig_size.x / max(orig_size.z, 0.0001), 4),
            'y_to_z': round(orig_size.y / max(orig_size.z, 0.0001), 4),
        },
        'is_likely_planar': round(min(orig_size.x, orig_size.y, orig_size.z) / max(orig_max_dim, 0.0001), 6) < 0.02,
    },
    'glb_bounds': {
        'min': [round(glb_min.x, 4), round(glb_min.y, 4), round(glb_min.z, 4)],
        'max': [round(glb_max.x, 4), round(glb_max.y, 4), round(glb_max.z, 4)],
        'size': [round(glb_size.x, 4), round(glb_size.y, 4), round(glb_size.z, 4)],
        'center': [round(glb_center.x, 4), round(glb_center.y, 4), round(glb_center.z, 4)],
        'max_dim': round(glb_max_dim, 4),
        'dim_ratios': {
            'x_to_y': round(glb_size.x / max(glb_size.y, 0.0001), 4),
            'x_to_z': round(glb_size.x / max(glb_size.z, 0.0001), 4),
            'y_to_z': round(glb_size.y / max(glb_size.z, 0.0001), 4),
        },
        'is_likely_planar': round(min(glb_size.x, glb_size.y, glb_size.z) / max(glb_max_dim, 0.0001), 6) < 0.02,
    },
    'conversion_preserved_geometry': {
        'mesh_count_match': mesh_count == glb_mesh_count,
        'max_dim_ratio': round(glb_max_dim / max(orig_max_dim, 0.0001), 6),
    },
}
with open(stats_path, 'w') as f:
    json.dump(stats, f)

print('BLENDER_CONVERSION_OK')
