import os
import struct
import zlib

def crc32(data):
    return zlib.crc32(data) & 0xffffffff

def make_chunk(chunk_type, data):
    length = len(data)
    crc = crc32(chunk_type + data)
    return struct.pack('>I', length) + chunk_type + data + struct.pack('>I', crc)

def generate_png(width, height, r, g, b):
    header = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_chunk = make_chunk(b'IHDR', ihdr)

    raw_data = bytearray()
    cx, cy = width / 2.0, height / 2.0
    r_max = width * 0.45

    for y in range(height):
        raw_data.append(0) # filter type 0 (None)
        for x in range(width):
            dist = ((x - cx)**2 + (y - cy)**2)**0.5
            if dist < r_max:
                raw_data.extend([r, g, b])
            else:
                raw_data.extend([15, 23, 42]) # dark navy background

    compressed = zlib.compress(bytes(raw_data))
    idat_chunk = make_chunk(b'IDAT', compressed)
    iend_chunk = make_chunk(b'IEND', b'')

    return header + ihdr_chunk + idat_chunk + iend_chunk

dirs = [
    os.path.join(os.path.dirname(__file__), 'icons'),
    os.path.join(os.path.dirname(__file__), '..', 'extension', 'icons')
]

for d in dirs:
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'icon16.png'), 'wb') as f:
        f.write(generate_png(16, 16, 16, 185, 129))
    with open(os.path.join(d, 'icon48.png'), 'wb') as f:
        f.write(generate_png(48, 48, 16, 185, 129))
    with open(os.path.join(d, 'icon128.png'), 'wb') as f:
        f.write(generate_png(128, 128, 16, 185, 129))

print("Extension PNG icons successfully generated in assets/icons/ and extension/icons/")
