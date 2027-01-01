"""把 player.js、hand.js、hand-left.js 重新打包，让网页下载更快。形状一点不变，可以重复运行。

用 build.py、build_hand.py、build_left.py 重新生成模型以后，运行一次：python models/pack.py
做法：去掉游戏用不到的零件；顶点只记和上一个的差，这样网站传输时能压得更小。
打包过的数据以 ~ 开头，js/player.js 里的 unpack 负责还原；没打包的也能直接用。
"""
import json, base64, pathlib
import numpy as np

HERE = pathlib.Path(__file__).parent
UNUSED = {'grip', 'hair1'}  # 旧的手和旧对手的头发（hair0、hair2 裁判还在用）
TYPES = ['<i2', 'i1', None, '<u2', '<i2', 'i1']  # 位置、法线、颜色（不处理）、三角形、反手位置、反手法线


def pack(s, dt):
    if not s or not dt or s[0] == '~':
        return s
    a = np.frombuffer(base64.b64decode(s), dt).reshape(-1, 3).astype(np.int64)
    d = np.diff(a, axis=0, prepend=0).T.reshape(-1)
    if np.dtype(dt).itemsize == 2:
        d = (d + 32768) % 65536 - 32768
        z = np.where(d >= 0, d * 2, -d * 2 - 1)
        b = np.concatenate([z & 255, z >> 8])
    else:
        b = d % 256
    return '~' + base64.b64encode(b.astype('u1').tobytes()).decode()


def parts(ps):
    return [p[:2] + [pack(s, TYPES[i]) for i, s in enumerate(p[2:])] for p in ps]


for name in ('player.js', 'hand.js', 'hand-left.js'):
    f = HERE / name
    head, body = f.read_text(encoding='utf8').split('=', 1)
    data = json.loads(body.strip().rstrip(';'))
    if name == 'player.js':
        data[1] = parts([p for p in data[1] if p[0] not in UNUSED])
    else:
        data['parts'] = parts(data['parts'])
    f.write_bytes((head + '=' + json.dumps(data, separators=(',', ':')) + ';\n').encode('utf8'))
    print(name, f.stat().st_size)
