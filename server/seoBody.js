/*
  Вистинско ТЕЛО во HTML-от, по страница — не само главата.

  Зошто постои: до сега /__html/* ја менуваше само главата (<title>, опис,
  og:, JSON-LD), а телото остануваше празното CRA школче — <div id="root">
  и „You need to enable JavaScript to run this app." Google ги добиваше сите
  ~600 адреси од sitemap-от како ИСТА празна страница, различна само по
  метаподатоци, па ги подредуваше под „Crawled – currently not indexed":
  607 најдени, 26 индексирани. JSON-LD не е замена за содржина — Google го
  чита како опис ЗА страницата, не како самата страница.

  Што прави: од истите податоци од кои се гради главата (редот во базата,
  генерираните JSON фајлови за статиите) гради читлив HTML — наслов, текст,
  спецификации, цени и внатрешни линкови. Содржината е вистинска и иста со
  онаа што ја гледа посетителот; ништо не е скриено и ништо не е измислено
  за роботот (тоа би било cloaking).

  Како се вклопува со React: src/index.js користи createRoot, не
  hydrateRoot, па React го брише и го заменува содржајот на #root штом
  bundle-от ќе се вчита. Нема hydration mismatch, нема промена за
  посетителот освен што текстот се гледа порано — nginx го служи ова и на
  вистинските посетители, не само на роботите, затоа има и малку стил.
*/

import { displayBrand } from "../src/lib/brand.js";
import { tvPath } from "../src/lib/tvPath.js";
import { SPECIAL_FEATURES } from "../src/lib/specialFeatures.js";
import { legalPageFor } from "../src/lib/legalPages.js";

/* ------------------------------------------------------------------ *
 * Escaping
 * ------------------------------------------------------------------ */

export const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export const escAttr = (v) => esc(v).replace(/"/g, "&quot;");

/*
  Линк од статија или од податок: само http(s) и внатрешни патеки.
  Без ова, "javascript:" од некој иден извор би завршил во HTML-от.
*/
const safeHref = (href) => {
  const h = String(href || "").trim();
  if (!h) return null;
  if (h.startsWith("/")) return h;
  if (/^https?:\/\//i.test(h)) return h;
  // Контактот во политиката за приватност е mailto:.
  if (/^mailto:[^\s<>"]+$/i.test(h)) return h;
  return null;
};

/* ------------------------------------------------------------------ *
 * Форматирање — истите правила како во TvDetails.js
 * ------------------------------------------------------------------ */

// „—" кога вредноста навистина ја нема, никогаш измислена вредност.
const val = (v, suffix = "") => {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
  return `${v}${suffix}`;
};

const yesNo = (v) => (v === true ? "Да" : v || "Не");

const denars = (n) =>
  typeof n === "number" && n > 0 ? `${n.toLocaleString("mk-MK")} ден.` : "—";

// Истата логика како tvSpecs.js storeUrlFor и TvDetails.js — ако се менува,
// се менува на сите три места.
function storeUrlFor(storeName, store) {
  if (!store) return null;
  if (storeName === "Anhoch" && store.url) {
    return `https://www.anhoch.com/products/${store.url}`;
  }
  if (storeName === "Setec" && (store.handle || store.url)) {
    return `https://setec.mk/products/${store.handle || store.url}`;
  }
  if (storeName === "Neptun" && store.url) {
    return `https://www.neptun.mk/categories/${store.url.replace("https://www.neptun.mk/", "")}`;
  }
  if (storeName === "DDStore" && store.url) return store.url;
  return null;
}

/* ------------------------------------------------------------------ *
 * Градбени блокчиња
 * ------------------------------------------------------------------ */

const specRows = (pairs) =>
  pairs
    .filter(([, v]) => v !== undefined)
    .map(([label, v]) => `<tr><th scope="row">${esc(label)}</th><td>${esc(v)}</td></tr>`)
    .join("");

const specTable = (title, pairs) => {
  const rows = specRows(pairs);
  if (!rows) return "";
  return `<h2>${esc(title)}</h2><table class="pr-specs"><tbody>${rows}</tbody></table>`;
};

const linkList = (items) =>
  items.length
    ? `<ul class="pr-links">${items
        .map(({ href, text }) => `<li><a href="${escAttr(href)}">${esc(text)}</a></li>`)
        .join("")}</ul>`
    : "";

/* ------------------------------------------------------------------ *
 * Статии: blocks -> HTML
 * ------------------------------------------------------------------ */

// Еден ред текст: {text, bold, href} -> HTML.
function spans(content) {
  return (content || [])
    .map((s) => {
      let out = esc(s.text);
      if (s.bold) out = `<strong>${out}</strong>`;
      const href = safeHref(s.href);
      if (href) {
        const external = /^https?:\/\//i.test(href);
        out = `<a href="${escAttr(href)}"${
          external ? ' rel="nofollow noopener" target="_blank"' : ""
        }>${out}</a>`;
      }
      return out;
    })
    .join("");
}

function articleBlocks(blocks, absoluteImage) {
  return (blocks || [])
    .map((b) => {
      switch (b.type) {
        case "paragraph":
          return `<p>${spans(b.content)}</p>`;

        case "heading": {
          // h1 е насловот на статијата; телото почнува од h2 надолу, за да
          // остане една вистинска хиерархија на страницата.
          const level = Math.min(Math.max(Number(b.level) || 2, 2), 4);
          return `<h${level}>${spans(b.content)}</h${level}>`;
        }

        case "list": {
          const tag = b.ordered ? "ol" : "ul";
          const items = (b.items || [])
            .map((it) => `<li>${spans(Array.isArray(it) ? it : it?.content)}</li>`)
            .join("");
          return items ? `<${tag}>${items}</${tag}>` : "";
        }

        case "image": {
          const src = absoluteImage(b.src);
          if (!src) return "";
          const img = `<img src="${escAttr(src)}" alt="${escAttr(b.alt || "")}" loading="lazy"/>`;
          return b.caption
            ? `<figure>${img}<figcaption>${esc(b.caption)}</figcaption></figure>`
            : `<figure>${img}</figure>`;
        }

        case "quote":
          return `<blockquote><p>${spans(b.content)}</p></blockquote>`;

        default:
          return "";
      }
    })
    .join("");
}

/* ------------------------------------------------------------------ *
 * Заглавје и подножје — исти линкови на секоја страница, за да може
 * Google да стигне до секој дел од сајтот без JavaScript.
 * ------------------------------------------------------------------ */

const NAV = [
  { href: "/", text: "Телевизори" },
  { href: "/odberi-tv", text: "Одбери ТВ" },
  { href: "/novosti", text: "Новости" },
  { href: "/edu", text: "Еду" },
];

const chrome = (inner) =>
  `<header class="pr-top"><a class="pr-logo" href="/">Display.mk</a><nav>${NAV.map(
    (l) => `<a href="${escAttr(l.href)}">${esc(l.text)}</a>`
  ).join("")}</nav></header><main class="pr-main">${inner}</main>` +
  `<footer class="pr-foot"><a href="/uslovi">Услови за користење</a>` +
  `<a href="/privatnost">Политика за приватност</a></footer>`;

/*
  Малку стил, намерно вграден: nginx го служи ова и на вистинските
  посетители (@html е fallback за секој пат што не е фајл), па без ова
  првата слика пред да се вчита bundle-от би бил неформатиран текст.
*/
const STYLE = `<style>
.pr-wrap{max-width:960px;margin:0 auto;padding:16px;color:#1b1b1f;line-height:1.55;
font-family:'Open Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
.pr-wrap h1,.pr-wrap h2,.pr-wrap h3{font-family:'Manrope','Open Sans',sans-serif;line-height:1.25}
.pr-wrap h1{font-size:1.6rem;margin:.4em 0}
.pr-wrap h2{font-size:1.2rem;margin:1.4em 0 .4em}
.pr-wrap a{color:#242582}
.pr-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding-bottom:12px;
border-bottom:1px solid #e6e6ef}
.pr-top nav{display:flex;flex-wrap:wrap;gap:12px}
.pr-logo{font-weight:800;text-decoration:none}
.pr-specs{border-collapse:collapse;width:100%;max-width:560px;margin:.2em 0}
.pr-specs th,.pr-specs td{text-align:left;padding:6px 10px;border-bottom:1px solid #eee;
font-weight:400;vertical-align:top}
.pr-specs th{color:#5a5a6e;width:45%}
.pr-links{padding-left:1.1em}
.pr-wrap img{max-width:100%;height:auto}
.pr-foot{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px;padding-top:12px;
border-top:1px solid #e6e6ef;font-size:.9rem}
</style>`;

/* ------------------------------------------------------------------ *
 * Страниците
 * ------------------------------------------------------------------ */

function tvBody(meta, ctx) {
  const row = ctx.hydrate(meta.tv);
  const brand = displayBrand(row.brand);
  const name = `${brand} ${row.model}`.trim();

  const bits = [
    row.size ? `${row.size} инчи` : null,
    row.technology,
    row.resolution,
    row.refreshRate ? `${row.refreshRate}Hz` : null,
  ].filter(Boolean);

  let out = `<h1>${esc(name)}</h1>`;
  out += `<p>${esc(`${name} — ${bits.join(", ")}.`)} Спецификации и каде е достапен во Македонија.</p>`;

  const img = ctx.absoluteImage(row.image);
  if (img) {
    out += `<p><img src="${escAttr(img)}" alt="${escAttr(name)}" width="420"/></p>`;
  }

  // Каде го има — вистински цени од трговците, исто како на страницата.
  const stores = Object.entries(row.stores || {}).filter(([, s]) => s);
  if (stores.length) {
    out += `<h2>Каде го има?</h2><table class="pr-specs"><tbody>`;
    for (const [storeName, store] of stores) {
      const url = storeUrlFor(storeName, store);
      const label = url
        ? `<a href="${escAttr(url)}" rel="nofollow noopener">${esc(storeName)}</a>`
        : esc(storeName);
      const status =
        store.inStock === true
          ? "Достапно"
          : store.inStock === null || store.inStock === undefined
            ? "Провери залиха"
            : "Нема на залиха";
      out += `<tr><th scope="row">${label}</th><td>${esc(denars(store.price))} — ${esc(status)}</td></tr>`;
    }
    out += `</tbody></table>`;
  }

  out += specTable("Основни спецификации", [
    ["Големина", row.size ? `${row.size}"` : "—"],
    ["Резолуција", val(row.resolution)],
    ["Технологија", val(row.technology)],
    ["Освежување", row.refreshRate ? `${row.refreshRate}Hz` : "—"],
  ]);

  out += specTable("Паметни функции и конекции", [
    ["Година", val(row.year)],
    ["Оперативен систем", val(row.os)],
    ["HDMI", val(row.hdmi)],
    ["USB", val(row.usb)],
  ]);

  out += specTable("Слика", [
    ["Процесор на слика", val(row.pictureProcessor)],
    ["HDR формати", val(row.hdrFormats)],
    ["Осветленост", val(row.brightness)],
    ["Dolby Vision", row.dolbyVision ? "Да" : "Не"],
  ]);

  out += specTable("Звук", [
    ["Јачина", val(row.audioPower, row.audioPower ? " W" : "")],
    ["Канали", val(row.audioChannels)],
    ["Dolby Atmos", row.dolbyAtmos ? "Да" : "Не"],
  ]);

  out += specTable("Gaming", [
    ["VRR", row.vrr ? "Да" : "Не"],
    ["ALLM", row.allm ? "Да" : "Не"],
    ["AMD FreeSync", yesNo(row.freeSync)],
    ["NVIDIA G-Sync", row.gSync ? "Да" : "Не"],
  ]);

  const features = (row.specialFeatures || [])
    .map((key) => SPECIAL_FEATURES.find((f) => f.key === key))
    .filter(Boolean);

  if (features.length) {
    out += `<h2>Посебни карактеристики</h2><ul>`;
    for (const f of features) {
      out += `<li><strong>${esc(f.label)}</strong> — ${esc(f.description)}</li>`;
    }
    out += `</ul>`;
  }

  /*
    Внатрешни линкови до сродни телевизори.

    Ова е другата половина од проблемот: без JavaScript, ниедна страница не
    водеше до ниедна друга, па Google немаше како да стигне до телевизор
    освен преку sitemap-от. Истиот бренд и истата големина се вистинските
    две врски што посетителот и онака ги бара.
  */
  const related = ctx.relatedTvs(row);
  if (related.sameBrand.length) {
    out += `<h2>Други ${esc(brand)} телевизори</h2>`;
    out += linkList(
      related.sameBrand.map((r) => ({
        href: tvPath(r),
        text: `${displayBrand(r.brand)} ${r.model}${r.size ? ` — ${r.size}"` : ""}`,
      }))
    );
  }
  if (related.sameSize.length) {
    out += `<h2>Други телевизори од ${esc(row.size)}"</h2>`;
    out += linkList(
      related.sameSize.map((r) => ({
        href: tvPath(r),
        text: `${displayBrand(r.brand)} ${r.model}${r.technology ? ` — ${r.technology}` : ""}`,
      }))
    );
  }

  return out;
}

function articleBody(meta, ctx) {
  const a = meta.article;
  let out = `<h1>${esc(a.title)}</h1>`;

  const line = [
    a.category,
    a.date ? String(a.date).slice(0, 10) : null,
    a.author,
    a.readTime ? `${a.readTime} мин читање` : null,
  ].filter(Boolean);

  if (line.length) out += `<p class="pr-meta">${esc(line.join(" · "))}</p>`;

  const img = a.hasImage ? ctx.absoluteImage(a.image) : null;
  if (img) {
    out += `<figure><img src="${escAttr(img)}" alt="${escAttr(a.title)}"/>${
      a.imageCaption ? `<figcaption>${esc(a.imageCaption)}</figcaption>` : ""
    }</figure>`;
  }

  // Целото тело на статијата — ова е содржината заради која страницата
  // воопшто постои.
  const blocks = articleBlocks(a.blocks, ctx.absoluteImage);
  out += blocks || `<p>${esc(a.excerpt || "")}</p>`;

  const sectionName = meta.section.name === "novosti" ? "Новости" : "Еду";
  out += `<p><a href="${escAttr(meta.section.basePath)}">Сите ${esc(sectionName.toLowerCase())}</a></p>`;

  return out;
}

function articleIndexBody(section, ctx) {
  const sectionName = section.name === "novosti" ? "Новости" : "Еду";
  const articles = ctx.articlesFor(section);

  let out = `<h1>${esc(
    section.name === "novosti" ? "Новости за телевизори" : "Еду — технологии кај телевизорите"
  )}</h1>`;

  out += `<p>${esc(
    section.name === "novosti"
      ? "Статии, совети и новости за телевизори на македонски."
      : "Што значат OLED, QLED, Mini LED, HDR, VRR и ALLM, објаснето едноставно."
  )}</p>`;

  if (!articles.length) return out;

  out += `<h2>${esc(`Сите ${sectionName.toLowerCase()}`)}</h2>`;

  for (const a of articles) {
    const href = `${section.basePath}/${encodeURIComponent(a.slug)}`;
    out += `<article class="pr-item"><h3><a href="${escAttr(href)}">${esc(a.title)}</a></h3>`;
    if (a.date) out += `<p class="pr-meta">${esc(String(a.date).slice(0, 10))}</p>`;
    if (a.excerpt) out += `<p>${esc(a.excerpt)}</p>`;
    out += `</article>`;
  }

  return out;
}

/*
  Условите и политиката за приватност. Текстот е ист објект од кој го
  исцртува и React (src/lib/legalPages.js), па не може да се разиде — кај
  правен текст тоа не е козметика. Блоковите се во истиот облик како кај
  статиите, затоа истиот исцртувач ги покрива.
*/
function legalBody(page) {
  return (
    `<h1>${esc(page.title)}</h1>` +
    `<p class="pr-meta">${esc(page.updated)}</p>` +
    articleBlocks(page.blocks, () => null)
  );
}

function homeBody(ctx) {
  let out = `<h1>Телевизори достапни во Македонија</h1>`;
  out += `<p>Сите телевизори достапни во Македонија на едно место. Филтрирај по големина и технологија, спореди модели и најди го вистинскиот телевизор според твоите потреби.</p>`;
  out += `<p><a href="/odberi-tv">Одбери ТВ — препорака според твојата соба, навики и буџет</a></p>`;

  const tvs = ctx.homeTvs();
  if (tvs.length) {
    out += `<h2>Телевизори</h2>`;
    out += linkList(
      tvs.map((r) => ({
        href: tvPath(r),
        text: `${displayBrand(r.brand)} ${r.model}${r.size ? ` — ${r.size}"` : ""}${
          r.technology ? `, ${r.technology}` : ""
        }`,
      }))
    );
  }

  for (const section of ctx.sections) {
    const articles = ctx.articlesFor(section).slice(0, 8);
    if (!articles.length) continue;
    out += `<h2>${esc(section.name === "novosti" ? "Новости" : "Еду")}</h2>`;
    out += linkList(
      articles.map((a) => ({
        href: `${section.basePath}/${encodeURIComponent(a.slug)}`,
        text: a.title,
      }))
    );
  }

  return out;
}

/* ------------------------------------------------------------------ *
 * Влезна точка
 * ------------------------------------------------------------------ */

/*
  Враќа HTML за внатре во <div id="root">, или празен текст кога за патот
  нема што смислено да се прикаже (тогаш останува досегашното однесување).
*/
export function bodyFor(meta, ctx) {
  let inner = "";

  if (meta.kind === "home") {
    inner = homeBody(ctx);
  } else if (meta.kind === "tv" && meta.tv) {
    inner = tvBody(meta, ctx);
  } else if (meta.kind === "article" && meta.article) {
    inner = articleBody(meta, ctx);
  } else if (!meta.found) {
    // Непостоечки телевизор/статија: страницата веќе враќа 404, телото само
    // го кажува истото читливо.
    inner =
      `<h1>Страницата не постои</h1>` +
      `<p>Адресата не води до телевизор или статија на Display.mk.</p>` +
      `<p><a href="/">Назад на телевизорите</a></p>`;
  } else {
    const section = ctx.sections.find((s) => s.basePath === meta.canonicalPath);
    const legal = legalPageFor(meta.canonicalPath);

    if (section) {
      inner = articleIndexBody(section, ctx);
    } else if (legal) {
      inner = legalBody(legal);
    } else if (meta.title) {
      // Останатите статични страници (/odberi-tv, /compare): наслов и опис.
      // Нивната содржина зависи од тоа што избрал посетителот, па нема
      // постојан текст што би се прикажал тука — ништо не се измислува.
      inner = `<h1>${esc(String(meta.title).replace(/\s*\|\s*Display\.mk$/, ""))}</h1>` +
        `<p>${esc(meta.description || "")}</p>`;
    }
  }

  if (!inner) return "";

  return `${STYLE}<div class="pr-wrap">${chrome(inner)}</div>`;
}

export default bodyFor;
