"""生成仓库内明确标记的演示 GIF（两帧循环，纯 Python，无第三方依赖）。

仅用于本地 fixture 测试，验证 GIF 不会被转成静态图。
"""
import struct
from pathlib import Path

WIDTH, HEIGHT = 240, 160
MIN_CODE_SIZE = 3  # 8 色全局调色板
CLEAR = 1 << MIN_CODE_SIZE
EOI = CLEAR + 1
BIT_WIDTH = MIN_CODE_SIZE + 1
MAX_LITERALS_PER_CLEAR = (1 << BIT_WIDTH) - (CLEAR + 2)

PALETTE = [
    (235, 230, 220),  # 0 背景
    (156, 63, 44),    # 1 砖红
    (47, 62, 70),     # 2 深蓝灰
    (217, 179, 130),  # 3 沙色
    (255, 255, 255),  # 4
    (120, 110, 96),   # 5
    (200, 120, 90),   # 6
    (40, 40, 38),     # 7
]


class BitWriter:
    def __init__(self):
        self.bits = []

    def write(self, value, width):
        for i in range(width):
            self.bits.append((value >> i) & 1)

    def bytes(self):
        out = bytearray()
        for i in range(0, len(self.bits), 8):
            byte = 0
            for j, bit in enumerate(self.bits[i:i + 8]):
                byte |= bit << j
            out.append(byte)
        return bytes(out)


def lzw_solid(color_index, pixel_count):
    writer = BitWriter()
    remaining = pixel_count
    while remaining > 0:
        writer.write(CLEAR, BIT_WIDTH)
        chunk = min(remaining, MAX_LITERALS_PER_CLEAR)
        for _ in range(chunk):
            writer.write(color_index, BIT_WIDTH)
        remaining -= chunk
    writer.write(EOI, BIT_WIDTH)
    data = writer.bytes()
    blocks = bytearray()
    for offset in range(0, len(data), 255):
        segment = data[offset:offset + 255]
        blocks.append(len(segment))
        blocks.extend(segment)
    blocks.append(0)
    return bytes([MIN_CODE_SIZE]) + bytes(blocks)


def build_frame(color_index, delay_cs):
    gce = bytes([0x21, 0xF9, 0x04, 0x04]) + struct.pack('<H', delay_cs) + bytes([0x00, 0x00])
    descriptor = bytes([0x2C, 0x00, 0x00, 0x00, 0x00]) + struct.pack('<HH', WIDTH, HEIGHT) + bytes([0x00])
    return gce + descriptor + lzw_solid(color_index, WIDTH * HEIGHT)


def main():
    out = Path(__file__).resolve().parent.parent / 'fixtures' / 'media' / 'demo-loop.gif'
    header = b'GIF89a'
    screen = struct.pack('<HHBBB', WIDTH, HEIGHT, 0xF7, 0x00, 0x00)
    palette = b''.join(bytes(rgb) for rgb in PALETTE)
    netscape = b'\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00'
    frames = build_frame(1, 50) + build_frame(2, 50)
    out.write_bytes(header + screen + palette + netscape + frames + b'\x3B')
    print(f'generated {out} ({out.stat().st_size} bytes, 2 frames)')


if __name__ == '__main__':
    main()
