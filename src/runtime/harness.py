# Runs inside Pyodide. Executes learner code with fresh globals, scripted input(),
# a clean working directory seeded with lesson files, and captured output.
import ast, builtins, difflib, inspect, io, json, os, re, shutil, sys, traceback

WORK = "/home/pyodide/work"

# Constructs the lessons don't use yet (by default). Concepts can narrow or widen this.
BANNED_NODES = {
    "ListComp": "list comprehension",
    "DictComp": "dict comprehension",
    "SetComp": "set comprehension",
    "GeneratorExp": "generator expression",
    "Lambda": "lambda",
    "NamedExpr": "walrus operator (:=)",
    "Match": "match statement",
    "Yield": "yield / generators",
    "YieldFrom": "yield from",
    "AsyncFunctionDef": "async def",
    "Await": "await",
    "Nonlocal": "nonlocal",
}
BANNED_IMPORTS = {"dataclasses", "collections", "itertools", "functools", "typing", "json", "csv", "pathlib", "re"}

FRIENDLY = {
    "KeyError": "That key isn't in the dictionary. Check the spelling, or use .get() if it might be missing.",
    "FileNotFoundError": "Python couldn't find that file. Check the file name, including the .txt part.",
    "NameError": "Python doesn't know that name yet. Is it spelled the same everywhere, and was it created before this line?",
    "TypeError": "Two things that don't fit together were combined, like adding a number to a string, or calling something with the wrong number of arguments.",
    "AttributeError": "That object doesn't have the attribute or method you asked for. Check the spelling, and whether you set it in __init__ with self.",
    "IndentationError": "The spacing at the start of a line is off. Everything inside a block needs the same indent.",
    "SyntaxError": "Python couldn't read this line. Look for a missing colon, bracket, or quote.",
    "ValueError": "The value had the right type but the wrong content, like int('abc').",
    "IndexError": "That position doesn't exist in the list. Lists start at 0 and stop at len - 1.",
    "ZeroDivisionError": "Something got divided by zero.",
    "RecursionError": "A function kept calling itself and never stopped. It needs an if that returns without calling itself again.",
    "TabError": "Some lines start with tabs and some with spaces. Delete the space at the start of each line and use 4 spaces every time.",
    "MemoryError": "The program tried to make something too big to hold. Check for a loop that keeps adding to a list or a string.",
    "EOFError": "The program asked for input and there was nothing left to read. Type the value under the output, or add a line in the program input box.",
    "UnsupportedOperation": "The file was opened in the wrong mode. 'r' reads, 'w' writes, 'a' adds to the end.",
}


def _friendly(etype, msg, code, line, names=()):
    """What went wrong in plain words, as exact as it can be: someone's first error should say what to do."""
    here = code.split("\n")[line - 1].strip() if line and 0 < line <= len(code.split("\n")) else ""
    at = f"Line {line}" if line else "One line"
    if etype == "NameError":
        m = re.match(r"name '(\w+)' is not defined", msg)
        name = m.group(1) if m else ""
        if name:
            # the line that makes it is there, but behind a #
            for i, ln in enumerate(code.split("\n"), 1):
                if "#" in ln and re.search(r"#.*\b" + re.escape(name) + r"\s*=(?!=)", ln):
                    return f"Line {i} starts its code after a #. Python skips everything after a #, so {name} was never made. Move that code to its own line."
            if name.lower() != name and hasattr(builtins, name.lower()):
                return f"Python cares about capital letters: write {name.lower()}, not {name}."
            for n in names:
                if n.lower() == name.lower() and n != name:
                    return f"You made {n}, but this line says {name}. Capital letters have to match."
            close = difflib.get_close_matches(name, [n for n in names if not n.startswith("__")] + [b for b in dir(builtins) if b.islower()], 1, 0.75)
            if close:
                return f"Python doesn't know {name}. Did you mean {close[0]}?"
            return f"Python doesn't know {name}. If it is a variable, make it on an earlier line. If it is meant to be words, put quotes around it."
    if etype in ("SyntaxError", "IndentationError", "TabError"):
        if "invalid character" in msg and any(q in msg for q in "\u201c\u201d\u2018\u2019"):
            return f"{at} has curly quotes. Python only reads straight ones, so delete them and type the quotes again here."
        if "unterminated" in msg and "string" in msg:
            return f"{at} opens a quote and never closes it. Put the same quote mark at the end of the words."
        m = re.match(r"'(.)' was never closed", msg)
        if m:
            return f"{at} opens a {m.group(1)} and never closes it. Add the matching {dict(zip('([{', ')]}')).get(m.group(1), ')')}."
        m = re.match(r"unmatched '(.)'", msg)
        if m:
            return f"{at} has a {m.group(1)} with nothing opening it. Take it out, or add the missing one before it."
        if msg.startswith("unexpected indent"):
            return f"{at} starts with extra spaces. Delete them, so it lines up with the line above."
        if msg.startswith("expected an indented block"):
            return f"{at} belongs inside the line above it, the one ending in a colon. Start it with 4 spaces."
        if msg.startswith("unindent does not match"):
            return f"{at} doesn't line up with the lines around it. Lines in the same block start with the same number of spaces."
        if msg.startswith("expected ':'"):
            return f"{at} needs a colon (:) at the end."
        if "Missing parentheses in call to 'print'" in msg:
            return "print needs parentheses around what it shows: print(...)."
        if "'=='" in msg and "instead of '='" in msg and re.match(r"(if|elif|while)\b", here):
            return f"{at} uses one =, which stores a value. To ask whether two things are equal, use ==."
        if "cannot assign to" in msg:
            return f"{at} has the = the wrong way round, or something that can't be a name on its left. The name goes on the left and the value on the right."
        if "forgot a comma" in msg:
            return f"{at} has two things side by side with nothing between them. Is a comma, a quote or a + missing?"
    return FRIENDLY.get(etype)


# Dunder methods the lessons don't teach yet (only __init__).
_ALLOWED_DUNDERS = {"__init__"}

def banned_used(code, extra_allowed=()):
    if "*" in extra_allowed:  # a practice test or an extra set: any code that works is right
        return []
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return []
    found = []
    for node in ast.walk(tree):
        name = type(node).__name__
        if name in BANNED_NODES and name not in extra_allowed:
            found.append(BANNED_NODES[name])
        if isinstance(node, ast.ClassDef):
            real_bases = [b for b in node.bases if not (isinstance(b, ast.Name) and b.id == "object")]
            if real_bases and "inheritance" not in extra_allowed:
                found.append("inheritance (class X(Y))")
            if node.decorator_list:
                found.append("decorators (@...)")
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            n = node.name
            if n.startswith("__") and n.endswith("__") and n not in _ALLOWED_DUNDERS and n not in extra_allowed:
                found.append(n + " (only __init__ is taught)")
            if node.decorator_list:
                found.append("decorators (@...)")
        if isinstance(node, ast.Attribute) and node.attr == "setdefault" and "setdefault" not in extra_allowed:
            found.append(".setdefault() (use in, or .get())")
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            mods = [a.name for a in node.names] if isinstance(node, ast.Import) else [node.module or ""]
            for m in mods:
                root = m.split(".")[0]
                if root in BANNED_IMPORTS and root not in extra_allowed:
                    found.append("import " + root)
    return sorted(set(found))

def style_notes(code, extra_allowed=()):
    """Correct Python the lesson isn't practicing: passes, but the learner should know."""
    if "*" in extra_allowed:
        return []
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return []
    notes = []
    kinds = {type(n).__name__ for n in ast.walk(tree)}
    if "With" in kinds:
        notes.append("You used with open(...). That is good Python. These lessons use f = open(...) and f.close() so you can see the file being closed, so try that here too.")
    if ("Try" in kinds or "TryStar" in kinds) and "try" not in extra_allowed:
        notes.append("You used try/except. That works, and it has its own topic later. Try solving this one without it.")
    return notes

def _reset_dir(files):
    os.chdir("/")
    if os.path.isdir(WORK):
        shutil.rmtree(WORK)
    os.makedirs(WORK)
    os.chdir(WORK)
    for path, content in (files or {}).items():
        full = os.path.join(WORK, path)
        os.makedirs(os.path.dirname(full) or WORK, exist_ok=True)
        with open(full, "w") as f:
            f.write(content)

def _read_dir():
    out = {}
    for root, _, names in os.walk(WORK):
        for n in names:
            full = os.path.join(root, n)
            rel = os.path.relpath(full, WORK)
            try:
                with open(full) as f:
                    out[rel] = f.read()
            except Exception:
                out[rel] = "<binary>"
    return out

def _error_info(exc, code_name, code="", names=()):
    etype = type(exc).__name__
    line = None
    if isinstance(exc, SyntaxError):
        line = exc.lineno
    else:
        for fr in traceback.extract_tb(exc.__traceback__):
            if fr.filename == code_name:
                line = fr.lineno
    msg = str(exc)
    if isinstance(exc, SyntaxError):
        msg = exc.msg
    return {"type": etype, "message": msg, "line": line, "friendly": _friendly(etype, msg, code, line, names)}

def _show(v):
    """How a value looks in the step-through variables panel."""
    try:
        if isinstance(v, io.IOBase):
            return "file object (" + str(getattr(v, "name", "")) + ("" if not v.closed else ", closed") + ")"
        t = type(v)
        if t.__module__ == "__main__" and not isinstance(v, type):
            attrs = ", ".join(k + "=" + repr(x) for k, x in vars(v).items())
            return t.__name__ + " object: " + attrs if attrs else t.__name__ + " object"
        if isinstance(v, type):
            return "class " + v.__name__
        r = repr(v)
        return r if len(r) <= 80 else r[:77] + "..."
    except Exception:  # noqa
        return "?"

def _snapshot(g):
    out = []
    for k, v in g.items():
        if k.startswith("__") or callable(v) and not isinstance(v, type) or type(v).__name__ == "module":
            continue
        out.append([k, _show(v)])
    return out

_said = None  # set by the page: hears the start of what a program prints, so a loop that has to be stopped still shows it

class _Out(io.StringIO):
    left = 0

    def write(self, s):
        if self.left > 0 and isinstance(s, str) and s:
            _said(s[: self.left])
            self.left -= len(s)
        return super().write(s)


# A program can change a built-in (print = 5 inside the builtins module). The next program starts with the real ones.
_REAL = dict(vars(builtins))

def _real_builtins():
    now = vars(builtins)
    for k in [k for k in now if k not in _REAL and k != "_"]:
        del now[k]
    for k, v in _REAL.items():
        if now.get(k) is not v:
            now[k] = v


def run(code, stdin=None, files=None, check=None, trace=False):
    """Run learner code once. Returns dict matching RunResult (minus ms/timedOut)."""
    _reset_dir(files)
    lines = list(stdin or [])
    out, err = _Out(), io.StringIO()
    if _said is not None and check is None:
        out.left = 3000

    starved = [False]  # input() was called with nothing left to read: the screen asks for the value and runs again

    def fake_input(prompt=""):
        out.write(str(prompt))
        if not lines:
            starved[0] = True
            raise EOFError("EOF when reading a line")
        starved[0] = False
        return lines.pop(0)  # as in most autograders: the prompt is printed, the typed input is not

    g = {"__name__": "__main__", "__builtins__": builtins}
    old_out, old_err, old_input = sys.stdout, sys.stderr, builtins.input
    sys.stdout, sys.stderr = out, err
    builtins.input = fake_input
    error = None
    check_error = None
    steps = []
    pending = {}  # per frame: the line that just started, recorded once it finishes (next line in that frame, or return)

    def seen(frame):
        """Inside a function, its own names come first: they are what the line is working with."""
        if frame.f_code.co_name == "<module>":
            return _snapshot(g)
        own = _snapshot(frame.f_locals)
        names = {k for k, _ in own}
        return own + [v for v in _snapshot(g) if v[0] not in names]

    def local(frame, event, arg):
        if len(steps) >= 300:
            return local
        key = id(frame)
        if event == "line":
            if key in pending:
                steps.append({"line": pending[key], "vars": seen(frame), "out": out.getvalue()})
            pending[key] = frame.f_lineno
        elif event == "return" and key in pending:
            steps.append({"line": pending.pop(key), "vars": seen(frame), "out": out.getvalue()})
        return local

    # class bodies aren't steps of their own (the step after the class shows it); methods are traced when called
    class_bodies = set()
    if trace:
        try:
            class_bodies = {(n.name, n.lineno) for n in ast.walk(ast.parse(code)) if isinstance(n, ast.ClassDef)}
        except SyntaxError:
            pass

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<student>" or (frame.f_code.co_name, frame.f_code.co_firstlineno) in class_bodies:
            return None
        return local

    try:
        try:
            if trace:
                sys.settrace(tracer)
            try:
                exec(compile(code, "<student>", "exec"), g)
            finally:
                if trace:
                    sys.settrace(None)
                    for ln in list(pending.values())[::-1]:  # anything still open when it stopped (an error)
                        steps.append({"line": ln, "vars": _snapshot(g), "out": out.getvalue()})
                    pending.clear()
        except SystemExit:
            pass
        except BaseException as e:  # noqa
            error = _error_info(e, "<student>", code, list(g))
        unclosed = sorted({str(getattr(v, "name", "?")) for v in list(g.values())
                           if isinstance(v, io.IOBase) and not v.closed and any(ch in str(getattr(v, "mode", "r")) for ch in "wax+")})
        before_check = len(out.getvalue())
        if check is not None and error is None:
            try:
                exec(compile(check, "<check>", "exec"), g)
            except AssertionError as e:
                check_error = str(e) or "a check didn't pass"
            except BaseException as e:  # noqa
                info = _error_info(e, "<check>")
                check_error = info["type"] + ": " + info["message"]
    finally:
        sys.stdout, sys.stderr = old_out, old_err
        _real_builtins()
        builtins.input = old_input
    res = {"stdout": out.getvalue(), "stderr": err.getvalue(), "files": _read_dir()}
    if unclosed:
        res["unclosed"] = unclosed
    if check is not None:
        res["checkStdout"] = out.getvalue()[before_check:]
    if error:
        res["error"] = error
        if starved[0] and error["type"] == "EOFError":
            res["needsInput"] = True
    if trace:
        res["steps"] = steps
    if check is not None:
        res["checkError"] = check_error
    return res

def _norm(s):
    return s.rstrip("\n")

def grade(code, tests, extra_allowed=()):
    results = []
    for t in tests:
        r = run(code, t.get("stdin"), t.get("files"), t.get("check"))
        passed = True
        expected = got = errtxt = None
        check_failed = False
        file_name = None
        # a test that runs check code compares only what the check printed, so his own test prints don't count
        stdout = r.get("checkStdout") if t.get("check") is not None and r.get("checkStdout") is not None else r["stdout"]
        if r.get("error"):
            passed = False
            e = r["error"]
            errtxt = e["type"] + ": " + e["message"] + (f" (line {e['line']})" if e.get("line") else "")
            if t.get("expectStdout") is not None:
                # still show what it should print next to whatever printed before the crash
                expected, got = t["expectStdout"], r.get("stdout") or ""
        if passed and t.get("expectStdout") is not None:
            if _norm(stdout) != _norm(t["expectStdout"]):
                passed = False
                expected, got = t["expectStdout"], stdout
        if passed and t.get("check") is not None and r.get("checkError"):
            passed = False
            errtxt = r["checkError"]
            check_failed = True
        if passed and t.get("expectFiles"):
            for p, content in t["expectFiles"].items():
                actual = r["files"].get(p)
                if actual is None or _norm(actual) != _norm(content):
                    passed = False
                    file_name = p
                    expected = content
                    got = actual if actual is not None else ""
                    if actual is None:
                        errtxt = f"{p} was never created"
                    break
        item = {"name": t["name"], "passed": passed, "hidden": bool(t.get("hidden")),
                "expected": expected, "got": got, "error": errtxt}
        if check_failed:
            item["checkFailed"] = True
        if r.get("error") and r["error"].get("friendly"):
            item["friendly"] = r["error"]["friendly"]
            if r["error"].get("type") == "EOFError":  # a test types the input: there is no box to add a line to
                where = f"Line {r['error']['line']}" if r["error"].get("line") else "Your code"
                item["friendly"] = where + " asked for input(), but the test had nothing left to give it. Call input() only as many times as the problem says."
        if file_name:
            item["file"] = file_name
        if not passed and t.get("why"):
            item["why"] = t["why"]
        if not passed and r.get("unclosed"):
            item["unclosed"] = r["unclosed"]
        results.append(item)
    bu = banned_used(code, extra_allowed)
    return {"passed": all(x["passed"] for x in results) and not bu, "results": results, "bannedUsed": bu,
            "notes": style_notes(code, extra_allowed)}


# ---------- Visualizer: a frames-and-objects trace of any program, one step per executed line ----------
VIZ_MAX_STEPS = 1000
_PRIMS = (int, float, bool, complex, str, type(None))

class _TooManySteps(Exception):
    pass

def visualize(code, stdin=None, files=None):
    _reset_dir(files)
    lines = list(stdin or [])
    out = io.StringIO()

    starved = [False]

    def fake_input(prompt=""):
        out.write(str(prompt))
        if not lines:
            starved[0] = True
            raise EOFError("EOF when reading a line")
        starved[0] = False
        val = lines.pop(0)
        out.write(val + "\n")  # show what was typed, like a real terminal
        return val

    g = {"__name__": "__main__", "__builtins__": builtins}
    keep = []      # holds every object we've numbered so ids are never reused
    ids = {}       # id(obj) -> small stable number
    frame_ids = {}
    steps = []
    last_line = [None]
    out_sent = [0]  # each step carries only the output printed since the last step; the runner rebuilds the rest
    # class bodies run like a function frame in CPython; know them so they read as "defining", not "calling"
    class_bodies = set()
    try:
        for node in ast.walk(ast.parse(code)):
            if isinstance(node, ast.ClassDef):
                class_bodies.add((node.name, node.lineno))
    except SyntaxError:
        pass

    def is_class_body(f):
        c = f.f_code
        return (c.co_name, c.co_firstlineno) in class_bodies

    def new_out():
        v = out.getvalue()
        d = v[out_sent[0]:]
        out_sent[0] = len(v)
        return d

    def ref_of(o):
        k = id(o)
        if k not in ids:
            ids[k] = len(ids) + 1
            keep.append(o)
        return ids[k]

    def enc(v, heap):
        if isinstance(v, _PRIMS):
            if isinstance(v, str):
                return ["str", repr(v) if len(v) <= 60 else repr(v[:57]) + "..."]
            return [type(v).__name__ if v is not None else "none", repr(v)]
        n = ref_of(v)
        if n not in heap:
            heap[n] = None  # placeholder breaks cycles
            heap[n] = enc_obj(v, heap)
        return ["ref", n]

    def enc_obj(v, heap):
        try:
            if isinstance(v, io.IOBase):
                return {"kind": "file", "label": "file", "name": str(getattr(v, "name", "")),
                        "mode": str(getattr(v, "mode", "")), "closed": bool(v.closed)}
            if isinstance(v, list):
                return {"kind": "list", "label": "list", "items": [enc(x, heap) for x in v[:60]], "more": max(0, len(v) - 60)}
            if isinstance(v, tuple):
                return {"kind": "tuple", "label": "tuple", "items": [enc(x, heap) for x in v[:60]], "more": max(0, len(v) - 60)}
            if isinstance(v, (set, frozenset)):
                items = list(v)
                try:
                    items.sort()
                except Exception:  # noqa
                    pass
                return {"kind": "set", "label": type(v).__name__, "items": [enc(x, heap) for x in items[:60]], "more": max(0, len(v) - 60)}
            if isinstance(v, dict):
                pairs = list(v.items())[:60]
                return {"kind": "dict", "label": "dict", "pairs": [[enc(k, heap), enc(x, heap)] for k, x in pairs], "more": max(0, len(v) - 60)}
            if type(v).__name__ in ("dict_keys", "dict_values", "dict_items"):
                return {"kind": "list", "label": type(v).__name__, "items": [enc(x, heap) for x in list(v)[:60]], "more": 0}
            if isinstance(v, type):
                attrs = [[k, enc(x, heap)] for k, x in vars(v).items() if not k.startswith("__") or inspect.isfunction(x)]
                return {"kind": "class", "label": v.__name__ + " class", "attrs": attrs}
            if inspect.isfunction(v) or inspect.ismethod(v):
                f = v.__func__ if inspect.ismethod(v) else v
                try:
                    sig = str(inspect.signature(f))
                except Exception:  # noqa
                    sig = "(...)"
                return {"kind": "function", "label": "function", "name": f.__name__ + sig}
            if callable(v) and type(v).__name__ == "builtin_function_or_method":
                return {"kind": "function", "label": "built-in function", "name": getattr(v, "__name__", "?")}
            if hasattr(v, "__dict__") and type(v).__module__ == "__main__":
                attrs = [[k, enc(x, heap)] for k, x in vars(v).items()]
                return {"kind": "instance", "label": type(v).__name__ + " instance", "attrs": attrs}
            r = repr(v)
            return {"kind": "other", "label": type(v).__name__, "repr": r if len(r) <= 80 else r[:77] + "..."}
        except Exception:  # noqa
            return {"kind": "other", "label": type(v).__name__, "repr": "?"}

    def visible(k, v):
        if k.startswith("__") or k == "__builtins__":
            return False
        return type(v).__name__ != "module"

    def snapshot(frame, event, arg):
        heap = {}
        stack = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == "<student>":
                stack.append(f)
            f = f.f_back
        stack.reverse()
        frames = []
        for f in stack:
            is_global = f.f_code.co_name == "<module>"
            src = g if is_global else f.f_locals
            fid = frame_ids.setdefault(id(f), len(frame_ids) + 1)
            if not is_global:
                keep.append(f)
            vars_ = [[k, enc(v, heap)] for k, v in list(src.items()) if visible(k, v)]
            name = "Global frame" if is_global else ("Defining class " + f.f_code.co_name if is_class_body(f) else f.f_code.co_name)
            fr = {"id": fid, "name": name, "vars": vars_}
            if not is_global and is_class_body(f):
                fr["classBody"] = True
            if f is frame and event == "return" and not is_global:
                fr["returnValue"] = enc(arg, heap)
            frames.append(fr)
        return frames, heap

    def record(frame, event, arg):
        if len(steps) >= VIZ_MAX_STEPS:
            raise _TooManySteps()
        frames, heap = snapshot(frame, event, arg)
        step = {"line": frame.f_lineno, "prevLine": last_line[0], "event": event,
                "frames": frames, "heap": [[k, heap[k]] for k in sorted(heap)], "out": new_out()}
        if event == "exception":
            et, ev, _ = arg
            step["exception"] = et.__name__ + ": " + str(ev)
        if is_class_body(frame):
            step["classBody"] = True
        steps.append(step)

    raised = set()  # frames whose last event was an exception: their "return" is the error leaving them

    def local(frame, event, arg):
        if event in ("line", "return", "exception"):
            if event == "return" and (frame.f_code.co_name == "<module>" or is_class_body(frame)):
                return local  # the "done" step shows the end; a class body has no return value worth showing
            if event == "exception":
                raised.add(id(frame))
            elif event == "line":
                raised.discard(id(frame))  # it was caught inside this frame
            if event == "return" and id(frame) in raised:
                raised.discard(id(frame))
                record(frame, "unwind", arg)
                return local
            record(frame, event, arg)
            if event == "line":
                last_line[0] = frame.f_lineno
        return local

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<student>":
            return None
        if event == "call" and frame.f_code.co_name != "<module>" and not is_class_body(frame):
            record(frame, "call", arg)
        return local

    old_out, old_input = sys.stdout, builtins.input
    sys.stdout = out
    builtins.input = fake_input
    error = None
    stopped = False
    try:
        try:
            compiled = compile(code, "<student>", "exec")
        except SyntaxError as e:
            error = _error_info(e, "<student>", code, list(g))
            compiled = None
        if compiled is not None:
            sys.settrace(tracer)
            try:
                exec(compiled, g)
            except _TooManySteps:
                stopped = True
            except SystemExit:
                pass
            except BaseException as e:  # noqa
                error = _error_info(e, "<student>", code, list(g))
            finally:
                sys.settrace(None)
    finally:
        sys.stdout = old_out
        _real_builtins()
        builtins.input = old_input
    # one last step showing how things ended: the program's final state, or where the error happened
    if steps and not stopped:
        last = dict(steps[-1])
        last["prevLine"] = last_line[0]
        last["line"] = None
        last["out"] = new_out()
        if error is None:
            heap = {}
            last["event"] = "done"
            last["frames"] = [{"id": 1, "name": "Global frame", "vars": [[k, enc(v, heap)] for k, v in list(g.items()) if visible(k, v)]}]
            last["heap"] = [[k, heap[k]] for k in sorted(heap)]
        else:
            last["event"] = "error"
            last["exception"] = error["type"] + ": " + error["message"]
        steps.append(last)
    res = {"steps": steps, "stdout": out.getvalue(), "stopped": stopped, "maxSteps": VIZ_MAX_STEPS, "outDelta": True}
    if error:
        res["error"] = error
        if starved[0] and error["type"] == "EOFError":
            res["needsInput"] = True
    return res

def handle(req_json):
    req = json.loads(req_json)
    if req["kind"] == "run":
        return json.dumps(run(req["code"], req.get("stdin"), req.get("files"), trace=bool(req.get("trace"))))
    if req["kind"] == "visualize":
        return json.dumps(visualize(req["code"], req.get("stdin"), req.get("files")))
    if req["kind"] == "grade":
        return json.dumps(grade(req["code"], req["tests"], tuple(req.get("extraAllowed") or ())))
    raise ValueError("unknown request kind")
