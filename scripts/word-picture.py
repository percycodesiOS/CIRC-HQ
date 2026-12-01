"""Convert a batch of illustrated lessons to embedded, universally supported Word pictures."""
import base64
import io
import json
import sys
from PIL import Image

results = []
for filename in json.load(sys.stdin):
    with Image.open(filename) as source:
        image = source.convert("RGB")
    image.thumbnail((940, 940), Image.Resampling.LANCZOS)
    encoded = io.BytesIO()
    image.save(encoded, "JPEG", quality=88, subsampling=0, optimize=False)
    results.append([image.width, image.height, base64.b64encode(encoded.getvalue()).decode("ascii")])
json.dump(results, sys.stdout)
