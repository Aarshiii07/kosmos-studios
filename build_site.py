"""Build a static site without the native export server or any user files."""
from pathlib import Path
import shutil
root = Path(__file__).resolve().parent
out = root / 'dist'
out.mkdir(exist_ok=True)
for name in ('demo.mp4', 'index.html', 'style.css'):
    shutil.copyfile(root / name, out / name)
shutil.copyfile(root / 'web/app.js', out / 'app.js')
renderer = (root / 'render.js').read_text(encoding='utf-8')
(out / 'render.js').write_text(renderer.split('export async function post')[0], encoding='utf-8')
