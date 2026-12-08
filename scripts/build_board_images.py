import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from urllib.request import Request, urlopen
from uuid import uuid4

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates


SCRIPT_DIR = Path(__file__).resolve().parent
CALIBRATION_FILE = SCRIPT_DIR / 'board-image-calibration.json'
OUTPUT_DIR = SCRIPT_DIR.parent / 'assets' / 'maps'


def read_source(source, source_dir):
    map_id = source['mapId']
    if source_dir is None:
        request = Request(source['source'], headers={
            'User-Agent': 'Mozilla/5.0',
            'Referer': 'https://wiki.biligame.com/',
        })
        with urlopen(request, timeout=30) as response:
            original = response.read()
    else:
        original = (source_dir / f'{map_id}.png').read_bytes()

    actual_hash = sha256(original).hexdigest()
    if actual_hash != source['sourceSha256']:
        raise ValueError(f"{source['name']} source SHA-256 changed: {actual_hash}")
    with Image.open(BytesIO(original)) as image:
        if image.size != tuple(source['size']):
            raise ValueError(f"{source['name']} source dimensions changed: {image.size}")
        return np.array(image.convert('RGBA'))


def blend_at_edge(coordinate, size, blend_pixels):
    weight = np.clip(np.minimum(coordinate, size - 1 - coordinate) / blend_pixels, 0, 1)
    return weight * weight * (3 - 2 * weight)


def calibrate(image, offsets, blend_pixels):
    height, width = image.shape[:2]
    y, x = np.indices((height, width), dtype=np.float32)
    # Offsets map each output pixel center back to the original image.
    normalized_x = (x + 0.5) / width - 0.5
    normalized_y = (y + 0.5) / height - 0.5
    dx, dy, dx_x, dx_y, dy_x, dy_y = np.asarray(offsets, dtype=np.float64)
    shift_x = (dx + dx_x * normalized_x + dx_y * normalized_y) * blend_at_edge(x, width, blend_pixels)
    shift_y = (dy + dy_x * normalized_x + dy_y * normalized_y) * blend_at_edge(y, height, blend_pixels)
    source = [y + shift_y, x + shift_x]
    channels = [map_coordinates(channel, source, order=1, mode='nearest') for channel in np.moveaxis(image, 2, 0)]
    return Image.fromarray(np.stack(channels, axis=-1))


def main():
    parser = argparse.ArgumentParser(description='Rebuild calibrated 2D maps from pinned BWiki originals.')
    parser.add_argument('--source-dir', type=Path, help='Use local BWiki originals named 0.png through 8.png.')
    parser.add_argument('--output-dir', type=Path, default=OUTPUT_DIR, help='Destination for the WebP maps.')
    args = parser.parse_args()
    calibration = json.loads(CALIBRATION_FILE.read_text(encoding='utf-8'))

    args.output_dir.mkdir(parents=True, exist_ok=True)
    # Use the output directory's permissions, including after moving the files on Windows.
    staging = args.output_dir / f'.board-images-{uuid4().hex}'
    staging.mkdir()
    try:
        for source in calibration['maps']:
            original = read_source(source, args.source_dir)
            image = calibrate(original, source['targetPixelToOriginalOffset'], calibration['edgeBlendPixels'])
            target = staging / f"{source['mapId']}.webp"
            image.save(target, format='WEBP', quality=calibration['quality'], method=6)
            print(f"{source['name']}: {image.width} x {image.height}, {target.stat().st_size:,} bytes")

        # Verify and render every input before replacing any published image.
        for image in staging.iterdir():
            image.replace(args.output_dir / image.name)
    finally:
        for image in staging.iterdir():
            image.unlink()
        staging.rmdir()


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from None
