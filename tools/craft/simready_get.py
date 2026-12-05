# NVIDIA SimReady Assets（CC-BY-4.0）から、1つの物の USD と色の絵（_alb）だけを取ってくる。
# 使い方: python3 -I simready_get.py <物の名前> <出力フォルダ>
import json, os, sys, urllib.request
R = 'https://huggingface.co/datasets/nvidia/simready-assets/resolve/main/'
A = 'https://huggingface.co/api/datasets/nvidia/simready-assets/tree/main/'
name, out = sys.argv[1], sys.argv[2]
files = json.load(urllib.request.urlopen(A + name + '?recursive=true'))
for f in files:
    p = f['path']
    if f['type'] != 'file' or '/.thumbs/' in p or 'source_assets' in p or 'LICENSE' in p: continue
    if '/Textures/' in p and not any(k in p for k in ('_alb', '_orm')): continue
    d = os.path.join(out, p)
    os.makedirs(os.path.dirname(d), exist_ok=True)
    if not os.path.exists(d): urllib.request.urlretrieve(R + p, d)
    print(f['size'], p)
