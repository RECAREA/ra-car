const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = file => readFileSync(path.join(root, file), "utf8");
const publicPages = ["landing/index.html", "vehicles.html", "terms.html", "privacy.html", "inquiry/showroom/runtime.mjs",
  "guide/sorento-carnival/index.html", "guide/rent-lease-installment-cost/index.html", "guide/quote-and-credit-check/index.html", "guide/rental-end-buyout-return/index.html", "guide/rental-quote-checklist/index.html"];

test("public pages name the same company, representative and email", () => {
  for (const file of publicPages) {
    const text = read(file);
    assert.match(text, /리카오토플랜/, `${file} company`);
    assert.match(text, /조홍철/, `${file} representative`);
    assert.match(text, /recarplan@gmail\.com/, `${file} email`);
    assert.match(text, /325-60-00844|010-6573-1038/, `${file} number or phone`);
    assert.doesNotMatch(text, /조용[철천]/, `${file} has an old name`);
    const mails = text.match(/[\w.+-]+@gmail\.com/g);
    assert.deepEqual([...new Set(mails)], ["recarplan@gmail.com"], `${file} has another address`);
  }
  for (const file of ["landing/index.html", "vehicles.html"]) assert.match(read(file), /re-car\.kr과는 다른 회사/);
});

test("sitemap lists only pages that search engines may index", () => {
  const paths = [...read("sitemap.xml").matchAll(/<loc>https:\/\/recarplan\.com\/([^<]*)<\/loc>/g)].map(match => match[1]);
  assert.ok(paths.includes("landing/") && paths.includes("vehicles.html"));
  for (const item of paths.filter(Boolean)) {
    const file = item.endsWith("/") ? `${item}index.html` : item;
    assert.ok(existsSync(path.join(root, file)), `${item} is missing`);
    assert.doesNotMatch(read(file), /<meta name="robots" content="noindex/, `${item} is noindex`);
  }
});

test("the vehicle list does not state a failure before one happens", () => {
  assert.doesNotMatch(read("vehicles.html"), /불러오지 못했습니다/);
  assert.match(read("script.js"), /vehicleError\.textContent \|\|= "차량 정보를 불러오지 못했습니다"/);
});

test("the vehicle guide is listed, linked and carries no amounts", () => {
  const page = read("guide/sorento-carnival/index.html");
  assert.match(page, /<link rel="canonical" href="https:\/\/recarplan\.com\/guide\/sorento-carnival\/">/);
  assert.match(read("sitemap.xml"), /<loc>https:\/\/recarplan\.com\/guide\/sorento-carnival\/<\/loc>/);
  for (const file of ["landing/index.html", "vehicles.html"]) assert.match(read(file), /href="\/guide\/sorento-carnival\/"/);
  assert.doesNotMatch(page, /\d[\d,.]*\s*(억|만)?\s*원|₩|최저가|승인 보장/);
});

test("every guide page is listed, reachable from another guide and carries no amounts", () => {
  const slugs = ["sorento-carnival", "rent-lease-installment-cost", "quote-and-credit-check", "rental-end-buyout-return", "rental-quote-checklist"];
  const sitemap = read("sitemap.xml");
  const linked = new Set();
  for (const slug of slugs) {
    const page = read(`guide/${slug}/index.html`);
    assert.match(page, new RegExp(`<link rel="canonical" href="https://recarplan.com/guide/${slug}/">`), slug);
    assert.ok(sitemap.includes(`<loc>https://recarplan.com/guide/${slug}/</loc>`), `${slug} not in sitemap`);
    assert.doesNotMatch(page, /\d[\d,.]*\s*(억|만)?\s*원|₩|최저가|승인 보장/, slug);
    for (const [, target] of page.matchAll(/href="\/guide\/([a-z0-9-]+)\/"/g)) {
      assert.ok(existsSync(path.join(root, `guide/${target}/index.html`)), `${slug} links to missing ${target}`);
      if (target !== slug) linked.add(target);
    }
  }
  assert.deepEqual([...linked].sort(), [...slugs].sort());
});
