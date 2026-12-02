import fs from "fs";
import { execSync } from "child_process";
import * as cheerio from "cheerio";

const OUTPUT = "./src/data/ddstoreTvs.json";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

function buildCurlCommand(url) {
  return `curl -s -A ${JSON.stringify(USER_AGENT)} ${JSON.stringify(url)}`;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function decodeResponse(raw) {
  let text = raw.trim();

  // Response-от е JSON string / escaped HTML.
  // Пробај прво како JSON.
  try {
    const parsed = JSON.parse(text);

    if (typeof parsed === "string") {
      return parsed;
    }

    // Ако е JSON object, побарај string што содржи product-item-link
    if (parsed && typeof parsed === "object") {
      for (const value of Object.values(parsed)) {
        if (typeof value === "string" && value.includes("product-item-link")) {
          return value;
        }
      }
    }
  } catch {
    // Не е чист JSON, продолжи со raw text.
  }

  // Ако останале escaped quotes
  return text
    .replace(/\\"/g, '"')
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&");
}

function getProductsFromHtml(raw) {
  const html = decodeResponse(raw);
  const $ = cheerio.load(html);

  const products = [];

  $("a.product-item-link").each((index, element) => {
    const link = $(element);

    const name = link
      .text()
      .replace(/\s+/g, " ")
      .trim();

    let url = link.attr("href") || "";

    if (!name || !url) return;

    if (url.startsWith("/")) {
      url = "https://ddstore.mk" + url;
    }

    const item = link.closest("li");

    const text = item
      .text()
      .replace(/\s+/g, " ")
      .trim();

    /*
     * Цената се чита од Magento атрибутот, не од текстот на производот.
     *
     * Зошто: текстот на <li> ги содржи и inline CSS/JS блоковите и рокот
     * за достава „7–10 дена". Старото /([\d.]+)\s*ден/ го фаќаше „10 дена"
     * („ден" е почеток и на „дена") и за Philips 43PFS6808 враќаше цена
     * 10 денари. Тоа влегува во priceHistory.jsonl и го крева
     * известувањето за поевтинување, па затоа се чита од
     * data-price-amount, каде што бројот е навистина цената.
     */
    const priceOf = type => {
      const raw = item
        .find(`[data-price-type="${type}"][data-price-amount]`)
        .first()
        .attr("data-price-amount");

      if (raw == null || raw === "") return null;

      // Magento враќа „14400.0002" / „11998.9952" — цената е цел денар.
      const value = Math.round(Number(raw));

      return Number.isFinite(value) && value > 0 ? value : null;
    };

    let price = priceOf("finalPrice");
    let regularPrice = priceOf("oldPrice");

    /*
     * Ако атрибутот го нема, се паѓа на текстот — но „ден" мора да е цел
     * збор („ден", „ден.", „денари"), за да не се фати „дена"/„денови".
     */
    const PRICE_IN_TEXT = /([\d.]+)\s*ден(?:ари)?(?![а-шА-Шa-z])/;

    if (price == null) {
      const priceMatch = text.match(PRICE_IN_TEXT);

      if (priceMatch) {
        price = Number(priceMatch[1].replace(/\./g, ""));
      }
    }

    if (regularPrice == null) {
      const regularMatch = text.match(
        new RegExp("Регуларна цена\\s*" + PRICE_IN_TEXT.source, "i")
      );

      if (regularMatch) {
        regularPrice = Number(
          regularMatch[1].replace(/\./g, "")
        );
      }
    }

    /*
     * Цена под 1.000 ден. не постои за телевизор — тоа е погрешно
     * прочитан број. Подобро без цена отколку со лажна.
     */
    if (price != null && price < 1000) price = null;
    if (regularPrice != null && regularPrice < 1000) regularPrice = null;

    const img = item.find("img").first();

    let image =
      img.attr("src") ||
      img.attr("data-src") ||
      img.attr("data-original") ||
      null;

    if (image && image.startsWith("/")) {
      image = "https://ddstore.mk" + image;
    }

    let inStock = null;

    if (
      text.includes("1-3 дена") ||
      text.includes("Во ДДСтор магацин") ||
      text.includes("Последно парче")
    ) {
      inStock = true;
    } else if (text.includes("Прашај за залиха")) {
  inStock = null;
} else if (text.includes("Нема залиха")) {
  inStock = false;
}

    products.push({
      name,
      price,
      regularPrice,
      inStock,
      image,
      url,
      store: "DDStore"
    });
  });

  return products;
}

async function scrape() {
  console.log("DDStore scraper");
  console.log("================");

  const allProducts = [];

  for (let page = 1; page <= 3; page++) {
    console.log(`\nСтрана ${page}...`);

    try {
      const pageUrl =
        page === 1
          ? "https://ddstore.mk/mk/monitorstvandprojectors/televisionsandequipment/televisions.html"
          : `https://ddstore.mk/mk/monitorstvandprojectors/televisionsandequipment/televisions.html?p=${page}`;

      const command = buildCurlCommand(pageUrl);

      const raw = execSync(command, {
        encoding: "utf8",
        maxBuffer: 20 * 1024 * 1024
      });

      console.log(`  Response: ${raw.length} карактери`);

      const products = getProductsFromHtml(raw);

      console.log(`  Пронајдени: ${products.length}`);

      if (products.length > 0) {
        console.log(`  Прв: ${products[0].name}`);
      }

      allProducts.push(...products);

      await sleep(3000);

    } catch (error) {
      console.log(`  Грешка: ${error.message}`);
    }
  }

  const uniqueProducts = Array.from(
    new Map(
      allProducts.map(product => [
        product.url,
        product
      ])
    ).values()
  );

  console.log(
    `\nВкупно уникатни DDStore телевизори: ${uniqueProducts.length}`
  );

  fs.writeFileSync(
    OUTPUT,
    JSON.stringify(uniqueProducts, null, 2)
  );

  console.log(`Зачувано во: ${OUTPUT}`);
}

scrape();