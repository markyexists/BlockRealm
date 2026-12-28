# Tower Tantrum models (Blender)

These scripts build every model the game loads from `models/`, in three styles:

Everything is made of blocks (no round shapes), in three levels of detail:

- `low`: simple, like the original game (fast on phones)
- `med`: more blocks and soft baked shadows
- `high`: the most blocks and detail

Run them with Blender's Python (Blender 4.1 or newer, or the `bpy` package):

    python3 blender/build.py                  # everything, all three styles
    python3 blender/build.py only=castle1     # just some models (keeps the rest of the file)
    python3 blender/build.py only=oak preview=1   # also renders /tmp/prev/oak_<style>.png

Files:

- `ttlib.py`: shape helpers that change with the style, shadow baking, and the exporter
- `m_castle.py`: castles and the gate
- `m_towers.py`: the nine defense towers, every upgrade level
- `m_scenery.py`: trees, rocks, ores, lamps, bushes
- `m_people.py`: body parts, helmets, weapons, shield, cape, and the Hollow King's gear

Each piece has a colour slot (wall, roof, tunic, skin...) so the game can recolour it per map and per team.
