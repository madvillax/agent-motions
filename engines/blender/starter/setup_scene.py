"""Clean studio starting scene: run over Blender MCP (execute_python) or
    blender -b -P setup_scene.py -- scene.blend
Camera 50 mm, three-point lights, shadow-catcher floor, dark world, AgX, 30 fps, 5 s.
"""
import math
import sys

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 128
scene.render.fps = 30
scene.frame_start, scene.frame_end = 1, 150
try:
    scene.view_settings.view_transform = "AgX"
except TypeError:
    scene.view_settings.view_transform = "Filmic"

world = bpy.data.worlds.new("World")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.01, 0.01, 0.012, 1)
scene.world = world

cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = 50
cam_data.dof.use_dof = True
cam_data.dof.aperture_fstop = 2.8
cam = bpy.data.objects.new("Camera", cam_data)
cam.location = (0, -6, 1.2)
cam.rotation_euler = (math.radians(84), 0, 0)
scene.collection.objects.link(cam)
scene.camera = cam

def area(name, loc, rot, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size, d.color = energy, size, color
    o = bpy.data.objects.new(name, d)
    o.location, o.rotation_euler = loc, [math.radians(a) for a in rot]
    scene.collection.objects.link(o)

area("Key", (3, -3, 4), (45, 0, 45), 800, 2.5)
area("Fill", (-4, -2, 2), (70, 0, -60), 150, 4)
area("Rim", (0, 4, 3), (-60, 0, 180), 1000, 1.5, (0.55, 0.65, 1))

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -1))
bpy.context.object.name = "Floor"
bpy.context.object.is_shadow_catcher = True

if "--" in sys.argv and sys.argv[sys.argv.index("--") + 1:]:
    bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--") + 1])
print("studio scene ready")
