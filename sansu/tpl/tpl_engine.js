"use strict";

(function () {
  const MINUS = "\u2212";

  const ID_RE = /^[a-z0-9_-]+$/;
  const VAR_INT_RE =
    /^([a-z][a-z0-9]*)\s*=\s*int\s+(-?\d+)\.\.(-?\d+)(?:\s+not\s+(-?\d+(?:\s*,\s*-?\d+)*))?$/;
  const VAR_PICK_RE =
    /^([a-z][a-z0-9]*)\s*=\s*pick\s+(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)*)$/;
  const LET_RE = /^([a-z][a-z0-9]*)\s*=\s*(.+)$/;

  const KNOWN_KEYS = new Set([
    "id",
    "title",
    "var",
    "let",
    "where",
    "q",
    "a",
    "h",
    "e",
  ]);
  const SINGLE_KEYS = new Set(["id", "title", "q", "a", "h"]);
  const CMP_OPS = new Set(["==", "!=", "<", "<=", ">", ">="]);

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function gcd(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    a = Math.abs(a);
    b = Math.abs(b);
    let guard = 0;
    while (b !== 0 && guard < 10000) {
      const t = a % b;
      a = b;
      b = t;
      guard++;
    }
    return Number.isFinite(a) ? a : NaN;
  }

  function lcm(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    a = Math.abs(a);
    b = Math.abs(b);
    if (a === 0 || b === 0) return 0;
    const g = gcd(a, b);
    return g === 0 ? 0 : (a / g) * b;
  }

  const FUNCS = {
    abs: { min: 1, max: 1, fn: (x) => Math.abs(x) },
    floor: { min: 1, max: 1, fn: (x) => Math.floor(x) },
    ceil: { min: 1, max: 1, fn: (x) => Math.ceil(x) },
    round: { min: 1, max: 1, fn: (x) => Math.round(x) },
    sqrt: { min: 1, max: 1, fn: (x) => Math.sqrt(x) },
    gcd: { min: 2, max: 2, fn: gcd },
    lcm: { min: 2, max: 2, fn: lcm },
    min: { min: 1, max: Infinity, fn: (...xs) => Math.min(...xs) },
    max: { min: 1, max: Infinity, fn: (...xs) => Math.max(...xs) },
  };

  function isTruthy(v) {
    return Number.isFinite(v) && v !== 0;
  }

  const format = {
    n(v) {
      if (typeof v !== "number" || !Number.isFinite(v)) return String(v);
      if (v === 0) return "0";
      if (Number.isInteger(v)) {
        return v < 0 ? MINUS + String(-v) : String(v);
      }
      const rounded = Number(v.toFixed(10));
      if (rounded === 0) return "0";
      return String(rounded).replace("-", MINUS);
    },

    sg(v) {
      if (typeof v !== "number" || !Number.isFinite(v)) return String(v);
      if (v === 0) return "(+0)";
      if (v < 0) return "(" + MINUS + format.n(-v) + ")";
      return "(+" + format.n(v) + ")";
    },

    pm(v) {
      if (typeof v !== "number" || !Number.isFinite(v)) return String(v);
      if (v === 0) return " + 0";
      if (v < 0) return " " + MINUS + " " + format.n(-v);
      return " + " + format.n(v);
    },

    frac(v) {
      if (typeof v !== "number" || !Number.isFinite(v)) return String(v);
      if (v === 0) return "0";
      if (Number.isInteger(v)) return format.n(v);
      for (let d = 1; d <= 1000; d++) {
        const num = Math.round(v * d);
        if (Math.abs(v * d - num) < 1e-9) {
          const sign = v < 0 ? MINUS : "";
          return sign + String(Math.abs(num)) + "/" + String(d);
        }
      }
      return format.n(v);
    },
  };

  function tokenize(src) {
    const tokens = [];
    let i = 0;
    const len = src.length;

    while (i < len) {
      const ch = src[i];
      if (ch === " " || ch === "\t") {
        i++;
        continue;
      }

      if (i + 1 < len) {
        const two = src.slice(i, i + 2);
        if (
          two === "||" ||
          two === "&&" ||
          two === "==" ||
          two === "!=" ||
          two === "<=" ||
          two === ">="
        ) {
          tokens.push({ type: two });
          i += 2;
          continue;
        }
      }

      if (
        ch === "+" ||
        ch === "-" ||
        ch === "*" ||
        ch === "/" ||
        ch === "%" ||
        ch === "^" ||
        ch === "!" ||
        ch === "<" ||
        ch === ">" ||
        ch === "(" ||
        ch === ")" ||
        ch === ","
      ) {
        tokens.push({ type: ch });
        i++;
        continue;
      }

      if (ch >= "0" && ch <= "9") {
        const start = i;
        while (i < len && src[i] >= "0" && src[i] <= "9") i++;
        if (i < len && src[i] === ".") {
          if (i + 1 >= len || src[i + 1] < "0" || src[i + 1] > "9") {
            return null;
          }
          i++;
          while (i < len && src[i] >= "0" && src[i] <= "9") i++;
        }
        tokens.push({ type: "num", value: Number(src.slice(start, i)) });
        continue;
      }

      if (ch >= "a" && ch <= "z") {
        const start = i;
        i++;
        while (
          i < len &&
          ((src[i] >= "a" && src[i] <= "z") || (src[i] >= "0" && src[i] <= "9"))
        ) {
          i++;
        }
        tokens.push({ type: "ident", value: src.slice(start, i) });
        continue;
      }

      return null;
    }

    return tokens;
  }

  function parseExprString(src) {
    const tokens = tokenize(src);
    if (!tokens || tokens.length === 0) return null;
    let pos = 0;

    function parseOr() {
      let left = parseAnd();
      if (!left) return null;
      while (pos < tokens.length && tokens[pos].type === "||") {
        pos++;
        const right = parseAnd();
        if (!right) return null;
        left = { type: "bin", op: "||", left, right };
      }
      return left;
    }

    function parseAnd() {
      let left = parseCmp();
      if (!left) return null;
      while (pos < tokens.length && tokens[pos].type === "&&") {
        pos++;
        const right = parseCmp();
        if (!right) return null;
        left = { type: "bin", op: "&&", left, right };
      }
      return left;
    }

    function parseCmp() {
      const left = parseAdd();
      if (!left) return null;
      if (pos < tokens.length && CMP_OPS.has(tokens[pos].type)) {
        const op = tokens[pos++].type;
        const right = parseAdd();
        if (!right) return null;
        if (pos < tokens.length && CMP_OPS.has(tokens[pos].type)) {
          return null;
        }
        return { type: "bin", op, left, right };
      }
      return left;
    }

    function parseAdd() {
      let left = parseMul();
      if (!left) return null;
      while (
        pos < tokens.length &&
        (tokens[pos].type === "+" || tokens[pos].type === "-")
      ) {
        const op = tokens[pos++].type;
        const right = parseMul();
        if (!right) return null;
        left = { type: "bin", op, left, right };
      }
      return left;
    }

    function parseMul() {
      let left = parseUnary();
      if (!left) return null;
      while (
        pos < tokens.length &&
        (tokens[pos].type === "*" ||
          tokens[pos].type === "/" ||
          tokens[pos].type === "%")
      ) {
        const op = tokens[pos++].type;
        const right = parseUnary();
        if (!right) return null;
        left = { type: "bin", op, left, right };
      }
      return left;
    }

    function parseUnary() {
      if (
        pos < tokens.length &&
        (tokens[pos].type === "-" || tokens[pos].type === "!")
      ) {
        const op = tokens[pos++].type;
        const arg = parseUnary();
        if (!arg) return null;
        return { type: "unary", op, arg };
      }
      return parsePow();
    }

    function parsePow() {
      const left = parsePrimary();
      if (!left) return null;
      if (pos < tokens.length && tokens[pos].type === "^") {
        pos++;
        const right = parseUnary();
        if (!right) return null;
        return { type: "bin", op: "^", left, right };
      }
      return left;
    }

    function parsePrimary() {
      if (pos >= tokens.length) return null;
      const tok = tokens[pos];

      if (tok.type === "num") {
        pos++;
        return { type: "num", value: tok.value };
      }

      if (tok.type === "ident") {
        pos++;
        if (pos < tokens.length && tokens[pos].type === "(") {
          pos++;
          const args = [];
          if (pos < tokens.length && tokens[pos].type === ")") {
            pos++;
            return { type: "call", name: tok.value, args };
          }
          while (true) {
            const arg = parseOr();
            if (!arg) return null;
            args.push(arg);
            if (pos >= tokens.length) return null;
            if (tokens[pos].type === ",") {
              pos++;
              continue;
            }
            if (tokens[pos].type === ")") {
              pos++;
              break;
            }
            return null;
          }
          return { type: "call", name: tok.value, args };
        }
        return { type: "var", name: tok.value };
      }

      if (tok.type === "(") {
        pos++;
        const expr = parseOr();
        if (!expr) return null;
        if (pos >= tokens.length || tokens[pos].type !== ")") return null;
        pos++;
        return expr;
      }

      return null;
    }

    const ast = parseOr();
    if (!ast || pos !== tokens.length) return null;
    return ast;
  }

  function checkAstNames(node, allowedNames, line, addErr) {
    if (!node) return;
    switch (node.type) {
      case "num":
        return;
      case "var":
        if (!allowedNames.has(node.name)) {
          addErr(line, "知らない名前「" + node.name + "」");
        }
        return;
      case "unary":
        checkAstNames(node.arg, allowedNames, line, addErr);
        return;
      case "bin":
        checkAstNames(node.left, allowedNames, line, addErr);
        checkAstNames(node.right, allowedNames, line, addErr);
        return;
      case "call":
        if (!hasOwn(FUNCS, node.name)) {
          addErr(line, "知らない名前「" + node.name + "」");
        } else {
          const spec = FUNCS[node.name];
          if (node.args.length < spec.min || node.args.length > spec.max) {
            addErr(line, "関数「" + node.name + "」の引数の数が違います");
          }
        }
        for (let i = 0; i < node.args.length; i++) {
          checkAstNames(node.args[i], allowedNames, line, addErr);
        }
        return;
    }
  }

  function evalAst(node, env) {
    try {
      switch (node.type) {
        case "num":
          return node.value;
        case "var":
          return hasOwn(env, node.name) ? env[node.name] : NaN;
        case "unary": {
          const v = evalAst(node.arg, env);
          if (node.op === "-") return -v;
          if (node.op === "!") return isTruthy(v) ? 0 : 1;
          return NaN;
        }
        case "bin": {
          const l = evalAst(node.left, env);
          const r = evalAst(node.right, env);
          switch (node.op) {
            case "||":
              return isTruthy(l) || isTruthy(r) ? 1 : 0;
            case "&&":
              return isTruthy(l) && isTruthy(r) ? 1 : 0;
            case "==":
              return l === r ? 1 : 0;
            case "!=":
              return l !== r ? 1 : 0;
            case "<":
              return l < r ? 1 : 0;
            case "<=":
              return l <= r ? 1 : 0;
            case ">":
              return l > r ? 1 : 0;
            case ">=":
              return l >= r ? 1 : 0;
            case "+":
              return l + r;
            case "-":
              return l - r;
            case "*":
              return l * r;
            case "/":
              return l / r;
            case "%":
              return l % r;
            case "^":
              return Math.pow(l, r);
            default:
              return NaN;
          }
        }
        case "call": {
          if (!hasOwn(FUNCS, node.name)) return NaN;
          const args = new Array(node.args.length);
          for (let i = 0; i < node.args.length; i++) {
            args[i] = evalAst(node.args[i], env);
          }
          return FUNCS[node.name].fn.apply(null, args);
        }
        default:
          return NaN;
      }
    } catch (_) {
      return NaN;
    }
  }

  function parseTemplateText(str) {
    const parts = [];
    let buf = "";
    let i = 0;
    const len = str.length;

    while (i < len) {
      const ch = str[i];
      if (ch === "{") {
        if (i + 1 < len && str[i + 1] === "{") {
          buf += "{";
          i += 2;
          continue;
        }
        const closeIdx = str.indexOf("}", i + 1);
        if (closeIdx === -1) {
          return { parts: [], unclosed: true, parseErrorExpr: null };
        }
        if (buf.length > 0) {
          parts.push({ type: "text", value: buf });
          buf = "";
        }
        const inner = str.slice(i + 1, closeIdx);
        let exprStr = inner;
        let fmt = "n";
        const lastPipe = inner.lastIndexOf("|");
        if (lastPipe !== -1 && (lastPipe === 0 || inner[lastPipe - 1] !== "|")) {
          const suffix = inner.slice(lastPipe + 1).trim();
          if (
            suffix === "n" ||
            suffix === "sg" ||
            suffix === "pm" ||
            suffix === "frac"
          ) {
            exprStr = inner.slice(0, lastPipe);
            fmt = suffix;
          }
        }
        const ast = parseExprString(exprStr);
        if (!ast) {
          return { parts: [], unclosed: false, parseErrorExpr: exprStr.trim() };
        }
        parts.push({ type: "expr", ast, fmt });
        i = closeIdx + 1;
        continue;
      }
      if (ch === "}") {
        if (i + 1 < len && str[i + 1] === "}") {
          buf += "}";
          i += 2;
          continue;
        }
        buf += "}";
        i++;
        continue;
      }
      buf += ch;
      i++;
    }

    if (buf.length > 0) {
      parts.push({ type: "text", value: buf });
    }
    return { parts, unclosed: false, parseErrorExpr: null };
  }

  function renderParts(parts, env) {
    let out = "";
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.type === "text") {
        out += p.value;
      } else {
        const val = evalAst(p.ast, env);
        out += format[p.fmt](val);
      }
    }
    return out;
  }

  const MAX_INT_RANGE = 100000;
  function parseBlock(blockLines, okIds) {
    const rawErrors = [];
    let seq = 0;
    function addErr(line, msg) {
      rawErrors.push({ line, msg, seq: seq++ });
    }

    const seenKeys = new Set();
    let tplId = null;
    let idLine = null;
    let title = null;

    const varLetItems = [];
    const whereItems = [];
    let qItem = null;
    let aItem = null;
    let hItem = null;
    const eItems = [];

    for (let i = 0; i < blockLines.length; i++) {
      const { line, trimmed } = blockLines[i];
      const colonIdx = trimmed.indexOf(":");
      if (colonIdx === -1) {
        addErr(line, "「キー: 値」の形ではありません");
        continue;
      }
      const key = trimmed.slice(0, colonIdx).trim();
      const val = trimmed.slice(colonIdx + 1).trim();

      if (!KNOWN_KEYS.has(key)) {
        addErr(line, "知らないキー「" + key + "」");
        continue;
      }

      if (SINGLE_KEYS.has(key)) {
        if (seenKeys.has(key)) {
          addErr(line, "「" + key + "」が2回あります");
          continue;
        }
        seenKeys.add(key);
      }

      if (key === "id") {
        if (!ID_RE.test(val)) {
          addErr(line, "id の書き方が違います");
        } else {
          tplId = val;
          idLine = line;
        }
      } else if (key === "title") {
        title = val;
      } else if (key === "var") {
        let m = VAR_INT_RE.exec(val);
        if (m) {
          const name = m[1];
          const lo = Number(m[2]);
          const hi = Number(m[3]);
          const notSet = new Set();
          if (m[4] !== undefined) {
            const parts = m[4].split(",");
            for (let j = 0; j < parts.length; j++) {
              notSet.add(Number(parts[j].trim()));
            }
          }
          varLetItems.push({ kind: "var_int", line, name, lo, hi, notSet });
        } else {
          m = VAR_PICK_RE.exec(val);
          if (m) {
            const name = m[1];
            const values = m[2].split(",").map((s) => Number(s.trim()));
            varLetItems.push({ kind: "var_pick", line, name, values });
          } else {
            addErr(line, "var の書き方が違います");
          }
        }
      } else if (key === "let") {
        const m = LET_RE.exec(val);
        if (!m) {
          addErr(line, "let の書き方が違います");
        } else {
          varLetItems.push({
            kind: "let",
            line,
            name: m[1],
            exprStr: m[2],
          });
        }
      } else if (key === "where") {
        whereItems.push({ line, exprStr: val });
      } else if (key === "q") {
        qItem = { line, text: val };
      } else if (key === "a") {
        aItem = { line, exprStr: val };
      } else if (key === "h") {
        hItem = { line, text: val };
      } else if (key === "e") {
        eItems.push({ line, text: val });
      }
    }

    const firstLine = blockLines[0].line;
    if (!seenKeys.has("id")) addErr(firstLine, "id がありません");
    if (!seenKeys.has("q")) addErr(firstLine, "q がありません");
    if (!seenKeys.has("a")) addErr(firstLine, "a がありません");

    const definedNames = new Set();
    const compiledVars = [];
    const compiledLets = [];

    for (let i = 0; i < varLetItems.length; i++) {
      const item = varLetItems[i];
      if (hasOwn(FUNCS, item.name)) {
        addErr(item.line, "名前「" + item.name + "」は使えません");
        continue;
      }
      if (definedNames.has(item.name)) {
        addErr(item.line, "名前「" + item.name + "」が重複しています");
        continue;
      }

      if (item.kind === "var_int") {
        const values = [];
        if (item.hi - item.lo + 1 > MAX_INT_RANGE) {
          addErr(item.line, "範囲が大きすぎます（" + item.name + "：最大 " + MAX_INT_RANGE + " 個まで）");
          definedNames.add(item.name);
          compiledVars.push({ name: item.name, values });
          continue;
        }
        for (let v = item.lo; v <= item.hi; v++) {
          if (!item.notSet.has(v)) values.push(v);
        }
        if (values.length === 0) {
          addErr(item.line, "範囲が空です（" + item.name + "）");
        }
        definedNames.add(item.name);
        compiledVars.push({ name: item.name, values });
      } else if (item.kind === "var_pick") {
        if (item.values.length === 0) {
          addErr(item.line, "範囲が空です（" + item.name + "）");
        }
        definedNames.add(item.name);
        compiledVars.push({ name: item.name, values: item.values });
      } else if (item.kind === "let") {
        const ast = parseExprString(item.exprStr);
        if (!ast) {
          addErr(item.line, "式が読めません：" + item.exprStr.trim());
        } else {
          checkAstNames(ast, definedNames, item.line, addErr);
        }
        definedNames.add(item.name);
        compiledLets.push({ name: item.name, ast });
      }
    }

    const compiledWheres = [];
    for (let i = 0; i < whereItems.length; i++) {
      const item = whereItems[i];
      const ast = parseExprString(item.exprStr);
      if (!ast) {
        addErr(item.line, "式が読めません：" + item.exprStr.trim());
      } else {
        checkAstNames(ast, definedNames, item.line, addErr);
        compiledWheres.push(ast);
      }
    }

    let aAst = null;
    if (aItem) {
      aAst = parseExprString(aItem.exprStr);
      if (!aAst) {
        addErr(aItem.line, "式が読めません：" + aItem.exprStr.trim());
      } else {
        checkAstNames(aAst, definedNames, aItem.line, addErr);
      }
    }

    function compileTextItem(item) {
      const res = parseTemplateText(item.text);
      if (res.unclosed) {
        addErr(item.line, "「{」が閉じていません");
        return null;
      }
      if (res.parseErrorExpr !== null) {
        addErr(item.line, "式が読めません：" + res.parseErrorExpr);
        return null;
      }
      for (let i = 0; i < res.parts.length; i++) {
        if (res.parts[i].type === "expr") {
          checkAstNames(res.parts[i].ast, definedNames, item.line, addErr);
        }
      }
      return res.parts;
    }

    const qParts = qItem ? compileTextItem(qItem) : null;
    const hParts = hItem ? compileTextItem(hItem) : null;
    const ePartsList = [];
    for (let i = 0; i < eItems.length; i++) {
      const parts = compileTextItem(eItems[i]);
      if (parts) ePartsList.push(parts);
    }

    if (tplId !== null && okIds.has(tplId)) {
      addErr(idLine, "id「" + tplId + "」が重複しています");
    }

    rawErrors.sort((x, y) => (x.line !== y.line ? x.line - y.line : x.seq - y.seq));
    const errors = rawErrors.map((e) => ({
      line: e.line,
      msg: e.msg,
      id: tplId,
    }));

    const ok = errors.length === 0;
    if (ok && tplId !== null) {
      okIds.add(tplId);
    }

    return {
      template: {
        id: tplId,
        title: title,
        ok: ok,
        _vars: compiledVars,
        _lets: compiledLets,
        _wheres: compiledWheres,
        _qParts: qParts,
        _aAst: aAst,
        _hParts: hParts,
        _ePartsList: ePartsList,
      },
      errors,
    };
  }

  function parse(text) {
    const src = typeof text === "string" ? text : "";
    const lines = src.split(/\r?\n/);
    const blocks = [];
    let current = [];

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed === "---") {
        if (current.length > 0) {
          blocks.push(current);
          current = [];
        }
        continue;
      }
      if (trimmed === "" || trimmed.startsWith("#")) {
        continue;
      }
      current.push({ line: i + 1, trimmed });
    }
    if (current.length > 0) {
      blocks.push(current);
    }

    const templates = [];
    const errors = [];
    const okIds = new Set();

    for (let i = 0; i < blocks.length; i++) {
      const res = parseBlock(blocks[i], okIds);
      templates.push(res.template);
      for (let j = 0; j < res.errors.length; j++) {
        errors.push(res.errors[j]);
      }
    }

    return { templates, errors };
  }

  function compile(template, random) {
    const rand = typeof random === "function" ? random : Math.random;
    if (!template || !template.ok) {
      return function () {
        return null;
      };
    }

    const vars = template._vars;
    const lets = template._lets;
    const wheres = template._wheres;
    const qParts = template._qParts;
    const aAst = template._aAst;
    const hParts = template._hParts;
    const ePartsList = template._ePartsList;
    const id = template.id;

    return function () {
      for (let attempt = 0; attempt < 500; attempt++) {
        const env = Object.create(null);

        for (let i = 0; i < vars.length; i++) {
          const list = vars[i].values;
          env[vars[i].name] = list[Math.floor(rand() * list.length)];
        }

        for (let i = 0; i < lets.length; i++) {
          env[lets[i].name] = evalAst(lets[i].ast, env);
        }

        let passed = true;
        for (let i = 0; i < wheres.length; i++) {
          if (!isTruthy(evalAst(wheres[i], env))) {
            passed = false;
          }
        }
        if (!passed) continue;

        const ans = evalAst(aAst, env);
        if (typeof ans !== "number" || !Number.isFinite(ans)) continue;

        const q = renderParts(qParts, env);
        const h = hParts ? renderParts(hParts, env) : "";
        let e = "";
        if (ePartsList.length > 0) {
          const eLines = new Array(ePartsList.length);
          for (let i = 0; i < ePartsList.length; i++) {
            eLines[i] = renderParts(ePartsList[i], env);
          }
          e = eLines.join("\n");
        }

        return { q, a: ans, h, e, tpl: id };
      }

      return null;
    };
  }

  function compileAll(text, random) {
    const { templates, errors } = parse(text);
    const gens = {};
    for (let i = 0; i < templates.length; i++) {
      const tpl = templates[i];
      if (tpl.ok) {
        gens[tpl.id] = compile(tpl, random);
      }
    }
    return { gens, errors, count: templates.length };
  }

  const API = {
    parse,
    compile,
    compileAll,
    format,
  };

  globalThis.SANSU_TPL = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})();
