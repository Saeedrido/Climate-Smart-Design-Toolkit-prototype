import bpy, os, sys, json

src = sys.argv[sys.argv.index('--') + 1]
dst = sys.argv[sys.argv.index('--') + 2]
stats_path = sys.argv[sys.argv.index('--') + 3]
progress_path = sys.argv[sys.argv.index('--') + 4] if len(sys.argv) > sys.argv.index('--') + 4 else None


def report(stage, pct):
    """Emit a real, file-backed progress update for the API status poller."""
    if not progress_path:
        return
    with open(progress_path, 'w') as f:
        json.dump({'stage': stage, 'progress': pct}, f)


report('Reading source geometry', 50)
bpy.ops.wm.read_factory_settings(use_empty=True)

# --- Import based on extension ---
ext = os.path.splitext(src)[1].lower()
report(f'Importing {ext.upper()} geometry', 58)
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

report('Preparing materials and surfaces', 72)

# Some architectural FBX exports contain geometry with zero material definitions.
# Blender's glTF exporter then emits an unshaded white model where walls, window
# frames and glazing all merge into one flat shape. Never invent textures or claim
# source materials exist: instead derive a clearly-labelled *semantic preview*
# palette from the real object names in the source file (e.g. "Basic Wall 225",
# "System Panel Glazed", "Rectangular Mullion", "Window-Casement", "Floor 75").
# Glazing is transparent so the interior is visible through real windows, and
# frames/mullions are dark anodized metal so window openings read crisply.
preview_palette_applied = False
if len(bpy.data.materials) == 0:
    preview_palette_applied = True

    def make_preview_material(name, rgb, roughness=0.8, metallic=0.0, alpha=1.0, ior=1.45, specular=0.5):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        if alpha < 1.0 and hasattr(mat, 'surface_render_method'):
            mat.surface_render_method = 'BLENDED'
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        if bsdf:
            bsdf.inputs['Base Color'].default_value = (rgb[0], rgb[1], rgb[2], alpha)
            bsdf.inputs['Roughness'].default_value = roughness
            bsdf.inputs['Metallic'].default_value = metallic
            bsdf.inputs['Alpha'].default_value = alpha
            if 'IOR' in bsdf.inputs:
                bsdf.inputs['IOR'].default_value = ior
            if 'Specular IOR Level' in bsdf.inputs:
                bsdf.inputs['Specular IOR Level'].default_value = specular
        return mat

    PALETTE_SPECS = {
        # Transparent glazing: see the room/furniture through real windows.
        'glazing': ('Preview · Glazing (transparent)', (0.40, 0.68, 0.80), 0.06, 0.0, 0.28, 1.45, 0.75),
        # Dark anodized frames, mullions, rails: crisp 3D outlines around openings.
        'frame': ('Preview · Dark anodized frame', (0.14, 0.17, 0.21), 0.34, 0.72, 1.0, 1.45, 0.5),
        'wall': ('Preview · Warm plaster wall', (0.89, 0.86, 0.80), 0.90, 0.0, 1.0, 1.45, 0.35),
        'roof': ('Preview · Roof / parapet', (0.40, 0.44, 0.49), 0.78, 0.08, 1.0, 1.45, 0.4),
        'slab': ('Preview · Concrete floor / stair', (0.70, 0.71, 0.70), 0.86, 0.0, 1.0, 1.45, 0.35),
        'water': ('Preview · Pool water (transparent)', (0.10, 0.56, 0.68), 0.08, 0.0, 0.62, 1.33, 0.7),
        'textile': ('Preview · Soft textile / curtain', (0.84, 0.79, 0.71), 0.95, 0.0, 1.0, 1.45, 0.25),
        'wood': ('Preview · Timber / furniture', (0.58, 0.42, 0.28), 0.70, 0.0, 1.0, 1.45, 0.4),
        'fixture': ('Preview · Appliance / fixture', (0.27, 0.30, 0.34), 0.36, 0.45, 1.0, 1.45, 0.55),
        'neutral': ('Preview · Neutral element', (0.76, 0.77, 0.78), 0.82, 0.0, 1.0, 1.45, 0.4),
    }
    PALETTE = {k: make_preview_material(*v) for k, v in PALETTE_SPECS.items()}

    # Ordered highest-priority first; only source object/parent names decide the class.
    RULES = [
        ('glazing', ('glass', 'glazed', 'glazing', 'sidelight', 'skylight', 'fenestration', 'window-casement', 'pane ')),
        ('frame', ('mullion', 'aluprof', 'handrail', 'top rail', 'bottom rail', 'rail ', 'trim-', ' trim', 'frame', 'sill', 'support - metal', 'profile', 'balustrade', 'molding', 'bracket')),
        ('water', ('pool', 'water', 'fountain', 'spa ')),
        ('roof', ('roof', 'ceiling', 'soffit', 'canopy', 'parapet', 'awning')),
        ('textile', ('curtain', 'blind', 'shade', 'fabric', 'upholstery', 'cushion', 'pillow', 'rug', 'carpet', 'sofa')),
        ('fixture', ('oven', 'stove', 'refrigerator', 'fridge', 'toilet', 'sink', 'faucet', 'plasma', 'screen', 'tv', 'air terminal', 'light fixture', 'lamp')),
        ('wood', ('bed', 'table', 'chair', 'cabinet', 'bench', 'shelf', 'desk', 'wood', 'timber', 'door')),
        ('slab', ('floor', 'slab', 'stair', 'landing', 'column', 'beam', 'foundation', 'footing')),
        ('wall', ('wall', 'partition', 'facade', 'cladding', 'stucco', 'plaster')),
    ]

    def classify_preview(obj):
        text = f"{obj.name} {obj.parent.name if obj.parent else ''}".lower()
        for category, keywords in RULES:
            if any(k in text for k in keywords):
                return PALETTE[category]
        return PALETTE['neutral']

    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        # Shared mesh datablocks cannot hold different per-object preview materials.
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        obj.data.materials.clear()
        obj.data.materials.append(classify_preview(obj))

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
report('Writing browser-ready GLB', 84)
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
report('Verifying converted geometry', 92)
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
    'preview_palette_applied': preview_palette_applied,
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
