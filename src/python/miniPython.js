// ==========================================================================
// miniPython — مفسّر Python مصغّر يعمل داخل المتصفح فوراً (بلا إنترنت).
// يدعم ما يحتاجه الفصل 1: print، التعليقات، المتغيرات، الأنواع، العمليات،
// f-strings، input()، القوائم البسيطة، والفهرسة.
// لا يدعم بعد: if / for / while / def / class / import (تأتي في فصول لاحقة).
//
// الواجهة الثابتة (لاستبداله بـ Pyodide لاحقاً دون تغيير بقية اللعبة):
//   runPython(code, { inputs: [] }) -> { stdout, vars, error, ok }
// ==========================================================================

class PyError extends Error {
  constructor(type, message, line = 0) {
    super(message);
    this.pyType = type;
    this.line = line;
  }
}

// ---------- القيم ----------
const mk = (t, v) => ({ t, v });
const NONE = mk("none", null);
const isNum = (x) => x.t === "int" || x.t === "float" || x.t === "bool";
const numVal = (x) => (x.t === "bool" ? (x.v ? 1 : 0) : x.v);

function typeName(x) {
  return { int: "int", float: "float", str: "str", bool: "bool", none: "NoneType", list: "list", type: "type" }[x.t] || x.t;
}

function fmtFloat(n) {
  if (Number.isNaN(n)) return "nan";
  if (!Number.isFinite(n)) return n > 0 ? "inf" : "-inf";
  if (Number.isInteger(n) && Math.abs(n) < 1e16) return n.toFixed(1);
  return String(n).replace("e+", "e+").replace(/e(\d)/, "e+$1");
}

function reprStr(s) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  const body = s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\t/g, "\\t");
  return q + (q === "'" ? body.replace(/'/g, "\\'") : body) + q;
}

function repr(x) {
  if (x.t === "str") return reprStr(x.v);
  if (x.t === "list") return "[" + x.v.map(repr).join(", ") + "]";
  return str(x);
}

function str(x) {
  switch (x.t) {
    case "int": return String(x.v);
    case "float": return fmtFloat(x.v);
    case "bool": return x.v ? "True" : "False";
    case "none": return "None";
    case "str": return x.v;
    case "list": return repr(x);
    case "type": return `<class '${x.v}'>`;
    default: return String(x.v);
  }
}

const truthy = (x) => (x.t === "list" ? x.v.length > 0 : x.t === "none" ? false : Boolean(x.v));

// ---------- التقسيم إلى رموز ----------
const KEYWORDS_UNSUPPORTED = new Set([
  "if", "elif", "else", "for", "while", "def", "class", "import", "from", "return",
  "try", "except", "with", "lambda", "pass", "break", "continue", "global", "del", "raise",
]);

function tokenize(src) {
  const toks = [];
  let i = 0;
  let line = 1;
  let depth = 0;
  const openStack = [];
  const n = src.length;
  const push = (k, v, extra = {}) => toks.push({ k, v, line, ...extra });

  while (i < n) {
    const c = src[i];
    if (c === "\n") {
      if (depth === 0) push("nl", "\n");
      line++;
      i++;
      continue;
    }
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "#") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "\\" && src[i + 1] === "\n") { i += 2; line++; continue; }

    // نصوص و f-strings
    if (c === '"' || c === "'" || (/[fF]/.test(c) && (src[i + 1] === '"' || src[i + 1] === "'"))) {
      const isF = /[fF]/.test(c);
      if (isF) i++;
      const q = src[i];
      const startLine = line;
      i++;
      let out = "";
      let closed = false;
      while (i < n) {
        const ch = src[i];
        if (ch === "\n") break;
        if (ch === "\\") {
          const nx = src[i + 1];
          const map = { n: "\n", t: "\t", "\\": "\\", "'": "'", '"': '"' };
          out += map[nx] !== undefined ? map[nx] : "\\" + (nx ?? "");
          i += 2;
          continue;
        }
        if (ch === q) { closed = true; i++; break; }
        out += ch;
        i++;
      }
      if (!closed) throw new PyError("SyntaxError", "unterminated string literal", startLine);
      toks.push({ k: isF ? "fstr" : "str", v: out, line: startLine });
      continue;
    }

    // أرقام
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
      let j = i;
      while (j < n && /[0-9_]/.test(src[j])) j++;
      let isFloat = false;
      if (src[j] === "." ) { isFloat = true; j++; while (j < n && /[0-9_]/.test(src[j])) j++; }
      if (/[eE]/.test(src[j] || "") && /[0-9+-]/.test(src[j + 1] || "")) {
        isFloat = true; j += 2; while (j < n && /[0-9]/.test(src[j])) j++;
      }
      if (/[A-Za-z_]/.test(src[j] || "")) throw new PyError("SyntaxError", "invalid decimal literal", line);
      const raw = src.slice(i, j).replace(/_/g, "");
      push("num", isFloat ? parseFloat(raw) : parseInt(raw, 10), { float: isFloat });
      i = j;
      continue;
    }

    // أسماء
    if (/[A-Za-z_\u0080-\uFFFF]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_\u0080-\uFFFF]/.test(src[j])) j++;
      push("name", src.slice(i, j));
      i = j;
      continue;
    }

    // عمليات
    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    if (["**=", "//="].includes(three)) { push("op", three); i += 3; continue; }
    if (["==", "!=", "<=", ">=", "**", "//", "+=", "-=", "*=", "/=", "%="].includes(two)) { push("op", two); i += 2; continue; }
    if ("+-*/%<>=(),[]:.".includes(c)) {
      if ("([".includes(c)) { depth++; openStack.push({ c, line }); }
      if (")]".includes(c)) {
        const o = openStack.pop();
        if (!o || (o.c === "(" && c !== ")") || (o.c === "[" && c !== "]")) {
          throw new PyError("SyntaxError", `unmatched '${c}'`, line);
        }
        depth--;
      }
      push("op", c);
      i++;
      continue;
    }
    throw new PyError("SyntaxError", `invalid character '${c}'`, line);
  }
  if (openStack.length) {
    const o = openStack[openStack.length - 1];
    throw new PyError("SyntaxError", `'${o.c}' was never closed`, o.line);
  }
  toks.push({ k: "nl", v: "\n", line });
  toks.push({ k: "eof", v: "", line });
  return toks;
}

// ---------- المحلّل (Parser) ----------
class Parser {
  constructor(toks) {
    this.toks = toks;
    this.p = 0;
  }
  get cur() { return this.toks[this.p]; }
  peek(o = 1) { return this.toks[this.p + o] || this.toks[this.toks.length - 1]; }
  isOp(v) { return this.cur.k === "op" && this.cur.v === v; }
  isName(v) { return this.cur.k === "name" && this.cur.v === v; }
  eatOp(v) {
    if (!this.isOp(v)) this.fail(`expected '${v}'`);
    return this.toks[this.p++];
  }
  fail(msg, tok = this.cur) {
    throw new PyError("SyntaxError", msg === "invalid syntax" ? msg : msg, tok.line);
  }

  parseProgram() {
    const body = [];
    while (this.cur.k !== "eof") {
      if (this.cur.k === "nl") { this.p++; continue; }
      body.push(this.parseStatement());
      if (this.cur.k !== "nl" && this.cur.k !== "eof") this.fail("invalid syntax");
    }
    return body;
  }

  parseStatement() {
    const t = this.cur;
    if (t.k === "name" && KEYWORDS_UNSUPPORTED.has(t.v)) {
      throw new PyError("UnsupportedError", t.v, t.line);
    }
    // تعيين: a = ... | a, b = ... | a += ...
    if (t.k === "name") {
      let q = this.p;
      const names = [];
      while (this.toks[q].k === "name") {
        names.push(this.toks[q].v);
        q++;
        if (this.toks[q].k === "op" && this.toks[q].v === ",") q++;
        else break;
      }
      const after = this.toks[q];
      if (names.length && after.k === "op" && after.v === "=") {
        this.p = q + 1;
        const values = [this.parseExpr()];
        while (this.isOp(",")) { this.p++; values.push(this.parseExpr()); }
        return { type: "assign", names, values, line: t.line };
      }
      if (names.length === 1 && after.k === "op" && ["+=", "-=", "*=", "/=", "%=", "**=", "//="].includes(after.v)) {
        this.p = q + 1;
        const value = this.parseExpr();
        return { type: "aug", name: names[0], op: after.v.slice(0, -1), value, line: t.line };
      }
    }
    const expr = this.parseExpr();
    return { type: "expr", expr, line: t.line };
  }

  parseExpr() { return this.parseOr(); }

  parseOr() {
    let l = this.parseAnd();
    while (this.isName("or")) { const line = this.cur.line; this.p++; l = { type: "bool", op: "or", l, r: this.parseAnd(), line }; }
    return l;
  }
  parseAnd() {
    let l = this.parseNot();
    while (this.isName("and")) { const line = this.cur.line; this.p++; l = { type: "bool", op: "and", l, r: this.parseNot(), line }; }
    return l;
  }
  parseNot() {
    if (this.isName("not")) { const line = this.cur.line; this.p++; return { type: "not", e: this.parseNot(), line }; }
    return this.parseCompare();
  }
  parseCompare() {
    const first = this.parseArith();
    const ops = [];
    const rest = [];
    for (;;) {
      let op = null;
      if (this.cur.k === "op" && ["==", "!=", "<", ">", "<=", ">="].includes(this.cur.v)) { op = this.cur.v; this.p++; }
      else if (this.isName("in")) { op = "in"; this.p++; }
      else if (this.isName("not") && this.peek().k === "name" && this.peek().v === "in") { op = "not in"; this.p += 2; }
      else if (this.isName("is")) { this.p++; op = this.isName("not") ? (this.p++, "is not") : "is"; }
      if (!op) break;
      ops.push(op);
      rest.push(this.parseArith());
    }
    return ops.length ? { type: "cmp", first, ops, rest, line: this.cur.line } : first;
  }
  parseArith() {
    let l = this.parseTerm();
    while (this.cur.k === "op" && (this.cur.v === "+" || this.cur.v === "-")) {
      const op = this.cur.v, line = this.cur.line; this.p++;
      l = { type: "bin", op, l, r: this.parseTerm(), line };
    }
    return l;
  }
  parseTerm() {
    let l = this.parseUnary();
    while (this.cur.k === "op" && ["*", "/", "//", "%"].includes(this.cur.v)) {
      const op = this.cur.v, line = this.cur.line; this.p++;
      l = { type: "bin", op, l, r: this.parseUnary(), line };
    }
    return l;
  }
  parseUnary() {
    if (this.cur.k === "op" && (this.cur.v === "-" || this.cur.v === "+")) {
      const op = this.cur.v, line = this.cur.line; this.p++;
      return { type: "unary", op, e: this.parseUnary(), line };
    }
    return this.parsePower();
  }
  parsePower() {
    const base = this.parsePostfix();
    if (this.isOp("**")) {
      const line = this.cur.line; this.p++;
      return { type: "bin", op: "**", l: base, r: this.parseUnary(), line };
    }
    return base;
  }
  parsePostfix() {
    let e = this.parseAtom();
    for (;;) {
      if (this.isOp("(")) {
        const line = this.cur.line; this.p++;
        const args = [];
        const kwargs = {};
        while (!this.isOp(")")) {
          if (this.cur.k === "name" && this.peek().k === "op" && this.peek().v === "=") {
            const k = this.cur.v; this.p += 2; kwargs[k] = this.parseExpr();
          } else args.push(this.parseExpr());
          if (this.isOp(",")) this.p++;
          else if (!this.isOp(")")) this.fail("invalid syntax. Perhaps you forgot a comma?");
        }
        this.p++;
        e = { type: "call", fn: e, args, kwargs, line };
      } else if (this.isOp("[")) {
        const line = this.cur.line; this.p++;
        const idx = this.parseExpr();
        this.eatOp("]");
        e = { type: "index", e, idx, line };
      } else break;
    }
    return e;
  }
  parseAtom() {
    const t = this.cur;
    if (t.k === "num") { this.p++; return { type: "lit", v: mk(t.float ? "float" : "int", t.v) }; }
    if (t.k === "str") {
      this.p++;
      let s = t.v;
      while (this.cur.k === "str") { s += this.cur.v; this.p++; }
      return { type: "lit", v: mk("str", s) };
    }
    if (t.k === "fstr") { this.p++; return this.parseFString(t); }
    if (t.k === "name") {
      this.p++;
      if (t.v === "True") return { type: "lit", v: mk("bool", true) };
      if (t.v === "False") return { type: "lit", v: mk("bool", false) };
      if (t.v === "None") return { type: "lit", v: NONE };
      if (["and", "or", "not", "in", "is"].includes(t.v)) this.fail("invalid syntax", t);
      return { type: "name", name: t.v, line: t.line };
    }
    if (t.k === "op" && t.v === "(") {
      this.p++;
      if (this.isOp(")")) { this.p++; return { type: "list", items: [], line: t.line }; }
      const e = this.parseExpr();
      this.eatOp(")");
      return e;
    }
    if (t.k === "op" && t.v === "[") {
      this.p++;
      const items = [];
      while (!this.isOp("]")) {
        items.push(this.parseExpr());
        if (this.isOp(",")) this.p++;
        else if (!this.isOp("]")) this.fail("invalid syntax. Perhaps you forgot a comma?");
      }
      this.p++;
      return { type: "list", items, line: t.line };
    }
    this.fail("invalid syntax", t);
    return null;
  }

  parseFString(tok) {
    const s = tok.v;
    const parts = [];
    let buf = "";
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === "{" && s[i + 1] === "{") { buf += "{"; i++; continue; }
      if (c === "}" && s[i + 1] === "}") { buf += "}"; i++; continue; }
      if (c === "{") {
        let j = i + 1, depth = 1;
        while (j < s.length && depth) { if (s[j] === "{") depth++; if (s[j] === "}") depth--; j++; }
        if (depth) throw new PyError("SyntaxError", "f-string: expecting '}'", tok.line);
        let inner = s.slice(i + 1, j - 1);
        let spec = "";
        const m = inner.match(/^(.*?)(?::([^:'"\]\)]*))?$/s);
        if (m && m[2] !== undefined && !/[(\[]/.test(m[2])) { inner = m[1]; spec = m[2]; }
        if (!inner.trim()) throw new PyError("SyntaxError", "f-string: empty expression not allowed", tok.line);
        const sub = new Parser(tokenizeInner(inner, tok.line));
        const expr = sub.parseExpr();
        if (sub.cur.k !== "nl" && sub.cur.k !== "eof") throw new PyError("SyntaxError", "f-string: invalid syntax", tok.line);
        if (buf) { parts.push({ text: buf }); buf = ""; }
        parts.push({ expr, spec });
        i = j - 1;
        continue;
      }
      buf += c;
    }
    if (buf) parts.push({ text: buf });
    return { type: "fstr", parts, line: tok.line };
  }
}

function tokenizeInner(src, line) {
  const toks = tokenize(src);
  toks.forEach((t) => (t.line = line));
  return toks;
}

// ---------- التنفيذ ----------
function pyDivmodFloor(a, b) { return Math.floor(a / b); }

function binop(op, a, b, line) {
  const err = (m) => new PyError("TypeError", m, line);
  if (op === "+") {
    if (a.t === "str" && b.t === "str") return mk("str", a.v + b.v);
    if (a.t === "list" && b.t === "list") return mk("list", [...a.v, ...b.v]);
    if (isNum(a) && isNum(b)) return numResult(numVal(a) + numVal(b), a, b);
    throw err(`unsupported operand type(s) for +: '${typeName(a)}' and '${typeName(b)}'` + (a.t === "str" || b.t === "str" ? "" : ""));
  }
  if (op === "-") {
    if (isNum(a) && isNum(b)) return numResult(numVal(a) - numVal(b), a, b);
    throw err(`unsupported operand type(s) for -: '${typeName(a)}' and '${typeName(b)}'`);
  }
  if (op === "*") {
    if (isNum(a) && isNum(b)) return numResult(numVal(a) * numVal(b), a, b);
    const rep = (s, n) => {
      if (n.v < 0) n = mk("int", 0);
      if (s.t === "str") {
        if (s.v.length * n.v > 100000) throw new PyError("MemoryError", "too large", line);
        return mk("str", s.v.repeat(n.v));
      }
      if (s.v.length * n.v > 100000) throw new PyError("MemoryError", "too large", line);
      return mk("list", Array.from({ length: n.v }, () => s.v).flat());
    };
    if ((a.t === "str" || a.t === "list") && b.t === "int") return rep(a, b);
    if ((b.t === "str" || b.t === "list") && a.t === "int") return rep(b, a);
    throw err(`can't multiply sequence by non-int of type '${typeName(a.t === "str" || a.t === "list" ? b : a)}'`);
  }
  if (isNum(a) && isNum(b)) {
    const x = numVal(a), y = numVal(b);
    if (op === "/") {
      if (y === 0) throw new PyError("ZeroDivisionError", "division by zero", line);
      return mk("float", x / y);
    }
    if (op === "//") {
      if (y === 0) throw new PyError("ZeroDivisionError", "integer division or modulo by zero", line);
      return numResult(pyDivmodFloor(x, y), a, b);
    }
    if (op === "%") {
      if (y === 0) throw new PyError("ZeroDivisionError", "integer modulo by zero", line);
      return numResult(x - y * Math.floor(x / y), a, b);
    }
    if (op === "**") {
      const r = Math.pow(x, y);
      const bothInt = a.t !== "float" && b.t !== "float" && y >= 0;
      return mk(bothInt ? "int" : "float", r);
    }
  }
  throw err(`unsupported operand type(s) for ${op}: '${typeName(a)}' and '${typeName(b)}'`);
}

function numResult(v, a, b) {
  return mk(a.t === "float" || b.t === "float" ? "float" : "int", v);
}

function equal(a, b) {
  if (isNum(a) && isNum(b)) return numVal(a) === numVal(b);
  if (a.t !== b.t) return false;
  if (a.t === "list") return a.v.length === b.v.length && a.v.every((x, i) => equal(x, b.v[i]));
  return a.v === b.v;
}

function compare(op, a, b, line) {
  if (op === "==") return equal(a, b);
  if (op === "!=") return !equal(a, b);
  if (op === "is") return equal(a, b) && (a.t === "none" || a.t === "bool");
  if (op === "is not") return !compare("is", a, b, line);
  if (op === "in" || op === "not in") {
    let r;
    if (b.t === "str" && a.t === "str") r = b.v.includes(a.v);
    else if (b.t === "list") r = b.v.some((x) => equal(x, a));
    else throw new PyError("TypeError", `argument of type '${typeName(b)}' is not iterable`, line);
    return op === "in" ? r : !r;
  }
  let x, y;
  if (isNum(a) && isNum(b)) { x = numVal(a); y = numVal(b); }
  else if (a.t === "str" && b.t === "str") { x = a.v; y = b.v; }
  else throw new PyError("TypeError", `'${op}' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`, line);
  return op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y;
}

function formatSpec(v, spec, line) {
  if (!spec) return str(v);
  const m = spec.match(/^([<>^]?)(\d*)(?:\.(\d+))?([df]?)$/);
  if (!m) throw new PyError("ValueError", `Invalid format specifier '${spec}'`, line);
  const [, align, width, prec, kind] = m;
  let s;
  if (kind === "f" || (prec !== undefined && isNum(v))) {
    if (!isNum(v)) throw new PyError("ValueError", "Unknown format code 'f' for object of type 'str'", line);
    s = numVal(v).toFixed(prec === undefined ? 6 : Number(prec));
  } else if (kind === "d") {
    if (v.t !== "int") throw new PyError("ValueError", "Unknown format code 'd' for object of type '" + typeName(v) + "'", line);
    s = String(v.v);
  } else s = str(v);
  const w = Number(width || 0);
  if (s.length < w) {
    const pad = w - s.length;
    const a = align || (isNum(v) ? ">" : "<");
    s = a === "<" ? s + " ".repeat(pad) : a === ">" ? " ".repeat(pad) + s : " ".repeat(pad >> 1) + s + " ".repeat(pad - (pad >> 1));
  }
  return s;
}

function runProgram(prog, inputs, sink) {
  const env = new Map();
  const out = sink.out;
  let inputIdx = 0;

  const builtins = {
    print(args, kw) {
      const sep = kw.sep ? str(kw.sep) : " ";
      const end = kw.end ? str(kw.end) : "\n";
      out.push(args.map(str).join(sep) + end);
      return NONE;
    },
    type(args, _kw, line) {
      if (args.length !== 1) throw new PyError("TypeError", "type() takes 1 argument", line);
      return mk("type", typeName(args[0]));
    },
    str(args) { return mk("str", args.length ? str(args[0]) : ""); },
    int(args, _kw, line) {
      const a = args[0];
      if (!a) return mk("int", 0);
      if (a.t === "str") {
        const s = a.v.trim().replace(/_/g, "");
        if (!/^[+-]?\d+$/.test(s)) throw new PyError("ValueError", `invalid literal for int() with base 10: ${reprStr(a.v)}`, line);
        return mk("int", parseInt(s, 10));
      }
      if (isNum(a)) return mk("int", Math.trunc(numVal(a)));
      throw new PyError("TypeError", `int() argument must be a string or a real number, not '${typeName(a)}'`, line);
    },
    float(args, _kw, line) {
      const a = args[0];
      if (!a) return mk("float", 0);
      if (a.t === "str") {
        const s = a.v.trim();
        if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) throw new PyError("ValueError", `could not convert string to float: ${reprStr(a.v)}`, line);
        return mk("float", parseFloat(s));
      }
      if (isNum(a)) return mk("float", numVal(a));
      throw new PyError("TypeError", `float() argument must be a string or a real number, not '${typeName(a)}'`, line);
    },
    bool(args) { return mk("bool", args.length ? truthy(args[0]) : false); },
    len(args, _kw, line) {
      const a = args[0];
      if (a && (a.t === "str" || a.t === "list")) return mk("int", a.v.length);
      throw new PyError("TypeError", `object of type '${a ? typeName(a) : "NoneType"}' has no len()`, line);
    },
    abs(args, _kw, line) {
      const a = args[0];
      if (!a || !isNum(a)) throw new PyError("TypeError", "bad operand type for abs()", line);
      return mk(a.t === "float" ? "float" : "int", Math.abs(numVal(a)));
    },
    round(args, _kw, line) {
      const a = args[0];
      if (!a || !isNum(a)) throw new PyError("TypeError", "type doesn't define __round__ method", line);
      if (args[1]) {
        const f = 10 ** args[1].v;
        return mk("float", Math.round(numVal(a) * f) / f);
      }
      const x = numVal(a);
      const r = Math.round(x);
      const even = Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; // التقريب البنكي
      return mk("int", even);
    },
    min(args, _kw, line) { return pick(args, (a, b) => compare("<", a, b, line)); },
    max(args, _kw, line) { return pick(args, (a, b) => compare(">", a, b, line)); },
    input(args) {
      if (args.length) out.push(str(args[0]));
      const v = inputIdx < inputs.length ? String(inputs[inputIdx]) : "";
      inputIdx++;
      return mk("str", v);
    },
  };
  function pick(args, better) {
    const list = args.length === 1 && args[0].t === "list" ? args[0].v : args;
    if (!list.length) throw new PyError("ValueError", "arg is an empty sequence", 0);
    return list.reduce((m, x) => (better(x, m) ? x : m));
  }

  function ev(n) {
    switch (n.type) {
      case "lit": return n.v;
      case "name": {
        if (env.has(n.name)) return env.get(n.name);
        if (builtins[n.name]) return { t: "builtin", v: n.name };
        throw new PyError("NameError", `name '${n.name}' is not defined`, n.line);
      }
      case "list": return mk("list", n.items.map(ev));
      case "fstr": return mk("str", n.parts.map((p) => (p.text !== undefined ? p.text : formatSpec(ev(p.expr), p.spec, n.line))).join(""));
      case "unary": {
        const v = ev(n.e);
        if (!isNum(v)) throw new PyError("TypeError", `bad operand type for unary ${n.op}: '${typeName(v)}'`, n.line);
        return mk(v.t === "float" ? "float" : "int", n.op === "-" ? -numVal(v) : numVal(v));
      }
      case "not": return mk("bool", !truthy(ev(n.e)));
      case "bool": {
        const l = ev(n.l);
        if (n.op === "and") return truthy(l) ? ev(n.r) : l;
        return truthy(l) ? l : ev(n.r);
      }
      case "bin": return binop(n.op, ev(n.l), ev(n.r), n.line);
      case "cmp": {
        let left = ev(n.first);
        for (let i = 0; i < n.ops.length; i++) {
          const right = ev(n.rest[i]);
          if (!compare(n.ops[i], left, right, n.line)) return mk("bool", false);
          left = right;
        }
        return mk("bool", true);
      }
      case "index": {
        const base = ev(n.e), idx = ev(n.idx);
        if (idx.t !== "int") throw new PyError("TypeError", `${base.t === "str" ? "string" : "list"} indices must be integers`, n.line);
        if (base.t !== "str" && base.t !== "list") throw new PyError("TypeError", `'${typeName(base)}' object is not subscriptable`, n.line);
        const len = base.v.length;
        const k = idx.v < 0 ? len + idx.v : idx.v;
        if (k < 0 || k >= len) throw new PyError("IndexError", `${base.t === "str" ? "string" : "list"} index out of range`, n.line);
        return base.t === "str" ? mk("str", base.v[k]) : base.v[k];
      }
      case "call": {
        const f = ev(n.fn);
        if (f.t !== "builtin") throw new PyError("TypeError", `'${typeName(f)}' object is not callable`, n.line);
        const args = n.args.map(ev);
        const kw = {};
        for (const k of Object.keys(n.kwargs)) kw[k] = ev(n.kwargs[k]);
        return builtins[f.v](args, kw, n.line);
      }
      default: throw new PyError("SyntaxError", "invalid syntax", n.line || 0);
    }
  }

  for (const st of prog) {
    if (st.type === "expr") ev(st.expr);
    else if (st.type === "assign") {
      const vals = st.values.map(ev);
      if (st.names.length === 1 && vals.length > 1) env.set(st.names[0], mk("list", vals)); // a = 1, 2 (tuple تقريبي)
      else if (st.names.length !== vals.length) {
        throw new PyError("ValueError", st.names.length > vals.length ? `not enough values to unpack (expected ${st.names.length}, got ${vals.length})` : `too many values to unpack (expected ${st.names.length})`, st.line);
      } else st.names.forEach((nm, i) => env.set(nm, vals[i]));
    } else if (st.type === "aug") {
      if (!env.has(st.name)) throw new PyError("NameError", `name '${st.name}' is not defined`, st.line);
      env.set(st.name, binop(st.op, env.get(st.name), ev(st.value), st.line));
    }
  }
  return { env, stdout: out.join("") };
}

/**
 * تنفيذ كود Python.
 * @returns {{ok:boolean, stdout:string, vars:Object, error:null|{type:string,message:string,line:number}}}
 */
export function runPython(code, { inputs = [] } = {}) {
  let stdout = "";
  const vars = {};
  const sink = { out: [] };
  try {
    const prog = new Parser(tokenize(String(code))).parseProgram();
    const res = runProgram(prog, inputs, sink);
    stdout = res.stdout;
    for (const [k, v] of res.env) {
      vars[k] = { type: typeName(v), repr: repr(v), value: v.t === "list" ? v.v.map((x) => x.v) : v.v };
    }
    return { ok: true, stdout, vars, error: null };
  } catch (e) {
    stdout = sink.out.join("");
    if (e instanceof PyError) {
      return { ok: false, stdout, vars, error: { type: e.pyType, message: e.message, line: e.line } };
    }
    return { ok: false, stdout, vars, error: { type: "InternalError", message: String(e && e.message), line: 0 } };
  }
}

/** ترجمة الأخطاء إلى عربية مباشرة وودودة */
export function explainError(err) {
  if (!err) return "";
  const where = err.line ? `السطر ${err.line}: ` : "";
  const m = err.message;
  switch (err.type) {
    case "SyntaxError": {
      if (/never closed/.test(m)) {
        const ch = m.match(/'(.)'/)?.[1] || "(";
        return `${where}خطأ في الكتابة: القوس ${ch} فُتح ولم يُغلق. أضف ${ch === "(" ? ")" : "]"} في النهاية.`;
      }
      if (/unterminated string/.test(m)) return `${where}خطأ في الكتابة: النص بدأ بعلامة اقتباس ولم يُغلق. أغلقه بنفس العلامة (" أو ').`;
      if (/unmatched/.test(m)) return `${where}خطأ في الكتابة: قوس زائد أو غير مطابق (${m.match(/'(.)'/)?.[1] || ""}).`;
      if (/forgot a comma/.test(m)) return `${where}خطأ في الكتابة: ربما نسيت فاصلة (,) بين القيم.`;
      if (/invalid character/.test(m)) return `${where}خطأ في الكتابة: يوجد رمز غير مسموح (${m.match(/'(.)'/)?.[1] || ""}). تأكد أنك لا تستخدم علامات اقتباس منحنية أو رموزاً عربية بدل الإنجليزية.`;
      if (/invalid decimal/.test(m)) return `${where}خطأ في الكتابة: الرقم متبوع بحروف. هل نسيت علامة العملية أو علامات الاقتباس؟`;
      return `${where}خطأ في الكتابة (SyntaxError): الجملة غير مفهومة لبايثون. راجع الأقواس وعلامات الاقتباس والمسافات.`;
    }
    case "NameError": {
      const nm = m.match(/'(.+)'/)?.[1] || "";
      return `${where}الاسم «${nm}» غير معروف. إمّا أنك لم تعرّفه قبل استخدامه، أو كتبته بحروف مختلفة (بايثون يفرّق بين الكبيرة والصغيرة: print وليس Print). وإن كان نصاً فضعه بين علامتي اقتباس.`;
    }
    case "TypeError":
      if (/unsupported operand type\(s\) for \+: 'int' and 'str'|'str' and 'int'/.test(m)) return `${where}لا يمكن جمع رقم مع نص مباشرة. حوّل الرقم بـ str() أو استخدم f-string.`;
      if (/can't multiply sequence/.test(m)) return `${where}لا يمكن ضرب نص في نص أو رقم عشري. الضرب يحتاج رقماً صحيحاً.`;
      return `${where}نوعا القيمتين لا يتوافقان في هذه العملية. (${m})`;
    case "ZeroDivisionError": return `${where}القسمة على صفر غير ممكنة.`;
    case "ValueError": return `${where}القيمة غير مناسبة لهذا الأمر. (${m})`;
    case "IndexError": return `${where}الرقم خارج حدود النص أو القائمة. العدّ يبدأ من 0.`;
    case "UnsupportedError": return `${where}الأمر «${m}» يُدرَّس في فصل لاحق، ولا يعمل في هذا الفصل. جرّب print والمتغيرات والعمليات الحسابية فقط.`;
    case "MemoryError": return `${where}النتيجة كبيرة جداً.`;
    default: return `${where}حدث خطأ غير متوقع: ${m}`;
  }
}
