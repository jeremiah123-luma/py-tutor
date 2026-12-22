#!/usr/bin/env python3
"""Makes the little animated picture for every lesson: python3 scripts/scenes/build.py

Each scene (scenes.py) is a few steps of real Python and what to draw after each one. This runs the steps, reads the
values out of Python and writes src/curriculum/scene-data.ts, so nothing in a picture is typed by hand.
`--check` only says whether the saved file is up to date."""
import contextlib, io, json, os, re, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
OUT = HERE.parent.parent / 'src/curriculum/scene-data.ts'


def shown(v):
    r = repr(v)
    if type(v).__module__ == 'scene':  # one of the lesson's own objects
        return 'a ' + type(v).__name__
    return r


def cells(v):
    return [c if c != ' ' else '␣' for c in v.replace('\n', '⏎')] if isinstance(v, str) else [shown(x) for x in v]


def draw(spec, ns):
    k, a, o = spec
    ev = lambda e: eval(e, ns)
    if k == 'box':
        return {'k': 'box', 'name': o.get('name', a), 'v': shown(ev(a))}
    if k == 'row':
        v = ev(a)
        lit = o.get('lit', [])
        n = len(v)
        return {'k': 'row', 'name': o.get('name', a), 'v': cells(v), 'lit': [i % n for i in lit] if n else [], 'idx': bool(o.get('idx')), 'str': isinstance(v, str), **({'wide': True} if o.get('wide') else {})}
    if k == 'dict':
        v = ev(a)
        return {'k': 'dict', 'name': o.get('name', a), 'v': [[shown(x), shown(y)] for x, y in v.items()], 'lit': [list(v).index(x) for x in o.get('lit', []) if x in v]}
    if k == 'ask':
        return {'k': 'ask', 'q': a, 'yes': bool(ev(a))}
    if k == 'fn':
        name, args = re.match(r'([\w.]+)\((.*)\)$', a, re.S).groups()
        with contextlib.redirect_stdout(io.StringIO()):
            r = ev(a)
        return {'k': 'fn', 'name': name, 'in': args, 'out': shown(r)}
    if k == 'idle':
        assert callable(ev(a))
        return {'k': 'fn', 'name': a, 'in': '?', 'out': '?', 'idle': True}
    if k == 'broke':
        name, args = re.match(r'([\w.]+)\((.*)\)$', a, re.S).groups()
        try:
            ev(a)
        except Exception:
            return {'k': 'fn', 'name': name, 'in': args, 'out': '💥'}
        raise RuntimeError(f'{a} did not break')
    if k == 'form':
        if a in ns:  # the names have to be the ones a real object gets
            assert list(vars(ev(a)())) == o['v'], a
        return {'k': 'obj', 'name': a, 'cls': '', 'v': [[x, '____'] for x in o['v']], 'lit': []}
    if k == 'tools':
        assert all(hasattr(ev(a), x) for x in o['v'])
        return {'k': 'row', 'name': a, 'v': o['v'], 'lit': [], 'idx': False, 'str': False}
    if k == 'file':
        return {'k': 'file', 'name': a, 'v': Path(a).read_text().splitlines() if Path(a).exists() else None, 'lit': o.get('lit', [])}
    if k == 'obj':
        v = ev(a)
        return {'k': 'obj', 'name': o.get('name', a), 'cls': type(v).__name__, 'v': [[x, shown(y)] for x, y in vars(v).items()], 'lit': [list(vars(v)).index(x) for x in o.get('lit', [])]}
    raise ValueError(k)


def build():
    from scenes import SCENES
    out = {}
    home = os.getcwd()
    for key, scene in SCENES.items():
        ns = {'__name__': 'scene'}
        frames = []
        with tempfile.TemporaryDirectory() as d:
            os.chdir(d)
            try:
                for name, text in scene['files'].items():
                    Path(name).write_text(text)
                for s in scene['steps']:
                    buf, err = io.StringIO(), None
                    with contextlib.redirect_stdout(buf):
                        try:
                            exec(s['run'], ns)
                        except Exception as e:
                            err = f'{type(e).__name__}: {e}'
                            if not s['err']:
                                raise RuntimeError(f'{key}: {s["code"]!r} raised {err}')
                    for f in list(ns.values()):  # so a file being written can be read for its picture
                        if isinstance(f, io.IOBase) and not f.closed and f.writable():
                            f.flush()
                    if s['err'] and not err:
                        raise RuntimeError(f'{key}: {s["code"]!r} should have raised')
                    fr = {'code': s['code'], 'say': s['say'], 'show': [draw(x, ns) for x in s['show']]}
                    if buf.getvalue():
                        fr['out'] = buf.getvalue().rstrip('\n')
                    if err:
                        fr['err'] = err
                    frames.append(fr)
            except Exception as e:
                raise RuntimeError(f'{key}: {e}') from e
            finally:
                os.chdir(home)
        out[key] = frames
    body = ',\n'.join(f'{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in out.items())
    return '// Made by scripts/scenes/build.py. Change scripts/scenes/scenes.py and run it again.\nexport default {\n' + body + '\n};\n', out


if __name__ == '__main__':
    made, n = build()
    if '--check' in sys.argv:
        ok = OUT.exists() and OUT.read_text() == made
        print('up to date' if ok else 'scene-data.ts is out of date: run python3 scripts/scenes/build.py')
        sys.exit(0 if ok else 1)
    OUT.write_text(made)
    print(len(n), 'scenes,', sum(map(len, n.values())), 'steps,', len(made) // 1024, 'KB')
