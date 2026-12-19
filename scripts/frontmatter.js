/*
  Заеднички читач на frontmatter. Користен и од scripts/buildNews.js (чита сè
  при градење) и од server/admin.js (менува само date/publishAt, без да
  ре-генерира остатокот од фајлот) — извадено тука за да не постои истата
  логика на два места.

  Shared frontmatter reader. Used by both scripts/buildNews.js (reads
  everything at build time) and server/admin.js (changes only date/publishAt,
  without re-serialising the rest of the file) — pulled out here so the same
  logic does not live in two places.
*/

/*
  A deliberately small frontmatter reader: `key: value` lines, plus folded
  blocks written as `key: >` followed by indented lines. That covers what the
  articles need without pulling in a YAML dependency.
*/
function parseFrontmatter(raw, fileName) {
  const normalized = raw.replace(/^﻿/, "").replace(/\r\n/g, "\n");

  if (!normalized.startsWith("---\n")) {
    throw new Error(`${fileName}: missing frontmatter block (--- at the top)`);
  }

  const end = normalized.indexOf("\n---", 3);

  if (end === -1) {
    throw new Error(`${fileName}: frontmatter block is never closed with ---`);
  }

  const headLines = normalized.slice(4, end).split("\n");
  const body = normalized.slice(end + 4).replace(/^\n+/, "");

  const data = {};

  let currentKey = null;

  for (const line of headLines) {
    if (line.trim() === "") {
      continue;
    }

    // Continuation line of a folded (`key: >`) value.
    if (currentKey && /^\s+\S/.test(line)) {
      data[currentKey] = `${data[currentKey]} ${line.trim()}`.trim();

      continue;
    }

    const match = line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(.*)$/);

    if (!match) {
      throw new Error(`${fileName}: cannot read frontmatter line "${line}"`);
    }

    const [, key, value] = match;

    if (value === ">" || value === "|") {
      data[key] = "";
      currentKey = key;

      continue;
    }

    data[key] = stripQuotes(value.trim());
    currentKey = null;
  }

  return { data, body };
}

function stripQuotes(value) {
  if (value.length > 1) {
    const first = value[0];
    const last = value[value.length - 1];

    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1);
    }
  }

  return value;
}

/*
  Полиња што се пишуваат како број или како true/false, значи БЕЗ наводници.
  Сè друго се запишува како "текст во наводници", исто како во самите статии.

  Fields written as a bare number or true/false, i.e. WITHOUT quotes.
  Everything else is written as "quoted text", the same way the article files
  already do it.
*/
const BARE_FIELDS = ["readTime", "featured", "id"];

/*
  Читачот горе ги вади наводниците со отсекување на првиот и последниот знак —
  нема escape-секвенци. Затоа вредност со ASCII " внатре би го расипала
  фајлот. Статиите и онака користат „ и " (македонски наводници), па ова
  бара истото наместо тивко да скрши нешто.

  The reader above unquotes by slicing off the first and last character —
  there are no escape sequences. A value containing an ASCII " would therefore
  corrupt the file. The articles use „ and " (Macedonian quotes) anyway, so
  this asks for the same instead of silently breaking something.
*/
function frontmatterValueError(key, value) {
  if (typeof value !== "string") return null;

  if (value.includes('"')) {
    return `Полето „${key}" не смее да содржи знак " — користи „ и " наместо него.`;
  }

  if (value.includes("\n")) {
    return `Полето „${key}" мора да биде во еден ред.`;
  }

  return null;
}

function formatFrontmatterValue(key, value) {
  if (BARE_FIELDS.includes(key)) return `${key}: ${value}`;

  return `${key}: "${value}"`;
}

/*
  Колку редови зафаќа полето што почнува на `index` — самиот ред плус сите
  негови вовлечени редови за продолжување (случајот `key: >`). Без ова,
  менување на преклопена вредност би ги оставило старите редови зад себе.

  How many lines the field starting at `index` occupies — the line itself plus
  any indented continuation lines (the `key: >` case). Without this, changing a
  folded value would leave its old lines behind.
*/
function fieldSpan(lines, index) {
  let span = 1;

  while (index + span < lines.length && /^\s+\S/.test(lines[index + span])) {
    span += 1;
  }

  return span;
}

function splitArticle(raw, fileName) {
  const normalized = raw.replace(/^\ufeff/, "").replace(/\r\n/g, "\n");

  if (!normalized.startsWith("---\n")) {
    throw new Error(`${fileName}: missing frontmatter block (--- at the top)`);
  }

  const end = normalized.indexOf("\n---", 3);

  if (end === -1) {
    throw new Error(`${fileName}: frontmatter block is never closed with ---`);
  }

  return {
    lines: normalized.slice(4, end).split("\n"),
    // Сè од затворачкото --- натаму, со неговиот празен ред — телото се менува
    // одделно, за да не се допира распоредот кога се менува само frontmatter.
    rest: normalized.slice(end),
  };
}

/*
  Менува именувани frontmatter-полиња и (по избор) телото на статијата, без да
  ги преформатира редовите што не се допрени — админ панелот не смее да
  преработи цела статија само затоа што сменил едно поле.

  Вредност "" (празно) значи: избриши го полето. За задолжителните полиња тоа
  го проверува повикувачот (server/admin.js), не оваа функција.

  Changes named frontmatter fields and (optionally) the article body, without
  reformatting the lines it does not touch — the admin panel must not rewrite a
  whole article just because one field changed.

  A value of "" means: delete the field. For required fields the caller
  (server/admin.js) is what enforces that, not this function.
*/
function updateArticleFile(raw, fileName, { fields = {}, body } = {}) {
  const { lines, rest } = splitArticle(raw, fileName);

  for (const [key, rawValue] of Object.entries(fields)) {
    const value = typeof rawValue === "string" ? rawValue.trim() : rawValue;

    const problem = frontmatterValueError(key, value);
    if (problem) throw new Error(problem);

    let index = -1;
    for (let i = 0; i < lines.length; i++) {
      // Вовлечените редови се продолжение на поле погоре, не ново поле.
      if (/^\s/.test(lines[i])) continue;
      if (new RegExp(`^${key}\\s*:`).test(lines[i])) {
        index = i;
        break;
      }
    }

    const remove = value === "" || value === null || value === undefined;

    if (index !== -1) {
      const span = fieldSpan(lines, index);

      if (remove) {
        lines.splice(index, span);
      } else {
        lines.splice(index, span, formatFrontmatterValue(key, value));
      }

      continue;
    }

    if (remove) continue;

    /*
      Ново поле: веднаш по `date` ако постои (така publishAt останува до
      датумот, како во постоечките статии), инаку на крајот.
    */
    const dateIndex = lines.findIndex((line) => /^date\s*:/.test(line));

    if (key === "publishAt" && dateIndex !== -1) {
      lines.splice(dateIndex + 1, 0, formatFrontmatterValue(key, value));
    } else {
      lines.push(formatFrontmatterValue(key, value));
    }
  }

  const head = `---\n${lines.join("\n")}`;

  if (body === undefined) return head + rest;

  // Телото секогаш се одделува од frontmatter-от со еден празен ред, и
  // завршува со точно еден нов ред — исто како во постоечките фајлови.
  const cleanBody = String(body).replace(/\r\n/g, "\n").replace(/^\n+/, "").replace(/\s+$/, "");

  return `${head}\n---\n\n${cleanBody}\n`;
}

/*
  Останува за повикувачите што менуваат само распоред. Сега само ја повикува
  updateArticleFile, за да нема две копии од истата логика.

  Kept for callers that only change the schedule. It now just calls
  updateArticleFile, so the same logic does not exist twice.
*/
function updateDateFields(raw, fileName, { date, publishAt }) {
  const { lines } = splitArticle(raw, fileName);

  if (!lines.some((line) => /^date\s*:/.test(line))) {
    throw new Error(`${fileName}: missing frontmatter field "date"`);
  }

  return updateArticleFile(raw, fileName, { fields: { date, publishAt } });
}

module.exports = {
  parseFrontmatter,
  stripQuotes,
  updateDateFields,
  updateArticleFile,
  frontmatterValueError,
};
