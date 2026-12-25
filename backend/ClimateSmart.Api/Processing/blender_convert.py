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

# Select all mesh objects for export.
bpy.ops.object.select_all(action='DESELECT')
for obj in bpy.context.scene.objects:
    if obj.type == 'MESH':
        obj.select_set(True)
if bpy.context.selected_objects:
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]

# --- Export GLB (optimised for browser rendering) ---
bpy.ops.export_scene.gltf(
    filepath=dst,
    export_format='GLB',
    export_copyright='climate-smart-design-toolkit',
    export_materials='EXPORT',
    export_image_format='NONE',
    export_image_webp_fallback=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_draco_color_quantization=10,
    export_extras=True,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
)

# --- Stats ---
mesh_count = sum(1 for o in bpy.context.scene.objects if o.type == 'MESH')
tri_count = sum(len(obj.data.polygons) for obj in bpy.context.scene.objects if obj.type == 'MESH' and hasattr(obj.data, 'polygons'))
mat_count = len(bpy.data.materials)
tex_count = len(bpy.data.images)

stats = {
    'mesh_count': mesh_count,
    'tri_count': tri_count,
    'mat_count': mat_count,
    'tex_count': tex_count,
}
with open(stats_path, 'w') as f:
    json.dump(stats, f)

print('BLENDER_CONVERSION_OK')
