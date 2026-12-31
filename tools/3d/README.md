# How the 3D files are made

These are the working scripts, kept so the scenes can be changed. They run in Blender as a Python module (`pip install bpy`, Python 3.13) with numpy, scipy and pillow, plus Node with `@gltf-transform/core`, `extensions`, `functions`, `meshoptimizer` and `sharp`. Paths point at a scratch folder, `/tmp/mh`: change them first.

- `people.py`: the two people, from MakeHuman data (npm `ara3d-data`, PyPI `makehuman` 1.3.2). `opt.mjs` and `tex.mjs` shrink the result.
- `hdb.py`: one bay of an HDB block in eight versions, with its paint and grime baked into one texture.
- `nature.py`: grass, leaves, trees, hedges and a car. `ptex.py`: paving, tiles, terrazzo, plaster and cloth.
- `rk.py`: shared kit for rooms. `r_*.py`: one room each, with furniture from Poly Haven (npm `fitout-assets`, unpacked by `dec.mjs`). `Q=.5 python r_hub.py` makes a quick draft; leave `Q` out for the final light, about 2 minutes a picture.
