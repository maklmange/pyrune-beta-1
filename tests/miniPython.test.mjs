// اختبارات المفسّر المصغّر — شغّلها بـ: node tests/miniPython.test.mjs
import { runPython, explainError } from "../src/python/miniPython.js";

let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; console.log("FAIL:", name, "\n  got :", JSON.stringify(got), "\n  want:", JSON.stringify(want)); }
}
const out = (c, o) => runPython(c, o).stdout;
const err = (c) => runPython(c).error?.type;

eq("print basic", out('print("WAKE")'), "WAKE\n");
eq("comment ignored", out('# هذا المصباح\nprint("WAKE")  # تعليق'), "WAKE\n");
eq("two args", out('print("a", 1, True)'), "a 1 True\n");
eq("sep/end", out('print("a","b",sep="-",end="!")'), "a-b!");
eq("vars", runPython('pulse_key = 42').vars.pulse_key.type, "int");
eq("str var", runPython('pulse_key = "hi"').vars.pulse_key.type, "str");
eq("float var", runPython('x = 3.14').vars.x.type, "float");
eq("bool var", runPython('x = True').vars.x.type, "bool");
eq("arith", out("print(2 + 3 * 4)"), "14\n");
eq("div", out("print(7 / 2)"), "3.5\n");
eq("floordiv", out("print(7 // 2, -7 // 2)"), "3 -4\n");
eq("mod", out("print(-7 % 3)"), "2\n");
eq("pow", out("print(2 ** 10, 2 ** -1)"), "1024 0.5\n");
eq("float whole", out("print(4 / 2)"), "2.0\n");
eq("float add", out("print(0.1 + 0.2)"), "0.30000000000000004\n");
eq("type", out("print(type(42))"), "<class 'int'>\n");
eq("type str", out('print(type("hi"))'), "<class 'str'>\n");
eq("type float", out("print(type(3.0))"), "<class 'float'>\n");
eq("type bool", out("print(type(True))"), "<class 'bool'>\n");
eq("fstring", out('n = "RUNE"\nprint(f"hi {n}!")'), "hi RUNE!\n");
eq("fstring expr", out('print(f"{2+3}")'), "5\n");
eq("fstring fmt", out('print(f"{3.14159:.2f}")'), "3.14\n");
eq("str mul", out('print("ab" * 3)'), "ababab\n");
eq("concat", out('print("a" + "b")'), "ab\n");
eq("compare", out("print(3 > 2, 3 == 3.0, 1 != 1)"), "True True False\n");
eq("chain", out("print(1 < 2 < 3)"), "True\n");
eq("and/or/not", out("print(True and False, True or False, not True)"), "False True False\n");
eq("int()", out('print(int("5") + 1)'), "6\n");
eq("float()", out('print(float("2.5"))'), "2.5\n");
eq("str()", out("print(str(5) + 'x')"), "5x\n");
eq("len", out('print(len("abc"), len([1,2]))'), "3 2\n");
eq("list", out("print([1, 'a', True])"), "[1, 'a', True]\n");
eq("index", out('print("abc"[0], "abc"[-1])'), "a c\n");
eq("aug", out("x = 1\nx += 4\nprint(x)"), "5\n");
eq("multi assign", out("a, b = 1, 2\nprint(a, b)"), "1 2\n");
eq("input", out('n = input("اسم؟ ")\nprint(n)', { inputs: ["RUNE"] }), "اسم؟ RUNE\n");
eq("multi-line call", out('print(1,\n  2)'), "1 2\n");
eq("round", out("print(round(2.5), round(3.5), round(3.14159, 2))"), "2 4 3.14\n");
eq("in", out('print("a" in "cat", 3 in [1,2])'), "True False\n");
eq("NameError", err("print(WAKE)"), "NameError");
eq("NameError Print", err('Print("x")'), "NameError");
eq("Syntax paren", err('print("WAKE"'), "SyntaxError");
eq("Syntax string", err('print("WAKE)'), "SyntaxError");
eq("Syntax stray", err("print(1 2)"), "SyntaxError");
eq("TypeError", err('print("a" + 1)'), "TypeError");
eq("ZeroDiv", err("print(1/0)"), "ZeroDivisionError");
eq("ValueError", err('int("abc")'), "ValueError");
eq("IndexError", err('"abc"[5]'), "IndexError");
eq("Unsupported if", err("if True:\n  print(1)"), "UnsupportedError");
eq("no output on syntax error", out('print("a")\nprint('), "");
eq("partial output before runtime error", out('print("a")\nprint(x)'), "a\n");
eq("explain NameError has name", explainError(runPython("print(WAKE)").error).includes("WAKE"), true);
eq("repeat limit", err('"a" * 10**9'), "MemoryError");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
