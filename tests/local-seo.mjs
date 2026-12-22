import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function load(path, dependencies = {}) {
  const input = fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const { outputText, diagnostics } = ts.transpileModule(input, {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  assert.equal(diagnostics?.filter((d) => d.category === ts.DiagnosticCategory.Error).length, 0);
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => {
    assert.ok(name in dependencies, "Unexpected import: " + name);
    return dependencies[name];
  }, URL, JSON, Number, console });
  return exports;
}
const helper = load("src/lib/seo/local-seo.ts");
assert.equal(helper.publicUrl("/shops"), "https://raipurdeal.com/shops");
assert.throws(() => helper.publicUrl("//external.test"));
assert.equal(helper.areaSlugFromDirectorySlug("area-shankar-nagar"), "shankar-nagar");
assert.equal(helper.areaDirectorySlug("telibandha"), "area-telibandha");
assert.equal(helper.areaSlugFromDirectorySlug("area-../../admin"), undefined);
assert.equal(helper.isDemoRecord({ facets: { seed: "demo" } }), true);
assert.equal(helper.isDemoRecord({ is_demo: true }), true);
assert.equal(helper.isDemoRecord({ facets: {} }), false);
const head = helper.localPageHead("/directory/area-pandri", "Pandri Shops", "Browse stores", true);
assert.equal(head.links[0].href, "https://raipurdeal.com/directory/area-pandri");
assert.ok(head.meta.some((x) => x.name === "robots" && x.content.includes("noindex")));
assert.equal(helper.serializeJsonLd({ name: "</script>" }).includes("</script>"), false);
const { buildListingHead } = load("src/lib/seo/listing-seo.ts", {
  "@/lib/seo/local-seo": helper,
  "@tanstack/react-router": { notFound: () => new Error("not found") },
  "@tanstack/react-query": { queryOptions: (v) => v },
  "@/lib/listings.functions": { getListingBySlug: () => undefined },
});
const product = { title:"Rice", slug:"rice", type:"product", area:{ name:"Pandri" }, price:100, currency:"INR", price_unit:"each", is_demo:false };
const result = buildListingHead(product, {title:"Marketplace", type:"product"}, "/marketplace");
assert.equal(result.links[0].href, "https://raipurdeal.com/marketplace/rice");
const schemas = result.scripts.map((s) => JSON.parse(s.children));
const productSchema = schemas.find((s) => s["@type"] === "Product");
assert.equal(productSchema.offers.price, 100);
assert.equal(productSchema.offers.availability, undefined);
assert.equal(productSchema.aggregateRating, undefined);
assert.ok(!buildListingHead({...product, type:"job"}, {title:"Jobs", type:"job"}, "/jobs").scripts.some((s) => JSON.parse(s.children)["@type"] === "Product"));
assert.ok(buildListingHead({...product, is_demo:true}, {title:"Marketplace", type:"product"}, "/marketplace").meta.some((m) => m.name === "robots"));
assert.ok(buildListingHead(product, {title:"Jobs", type:"job"}, "/jobs").meta.some((m) => m.name === "robots"));
const robots = fs.readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
assert.match(robots, /User-agent: OAI-SearchBot\s+Allow: \/\s+Disallow: \/auth/);
assert.match(robots, /Sitemap: https:\/\/raipurdeal\.com\/sitemap\.xml/);
console.log("Local SEO helper, demo guard, canonical URL, product schema and crawler rules passed.");
const home = fs.readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
assert.match(home, /rel: "canonical", href: "https:\/\/raipurdeal\.com\/"/);
assert.match(home, /loading="eager"/);
assert.match(home, /fetchPriority=\{isFirst \? "high" : "auto"\}/);
assert.doesNotMatch(home, /setInterval\(|framer-motion|Read More/i);
const root = fs.readFileSync(new URL("../src/routes/__root.tsx", import.meta.url), "utf8");
assert.doesNotMatch(root, /fonts\.googleapis\.com/);
const trip = fs.readFileSync(new URL("../src/components/home/TripPlannerHighlight.tsx", import.meta.url), "utf8");
assert.match(trip, /loading="lazy"/);
for (const path of ["privacy","terms"]) {
  const source = fs.readFileSync(new URL("../src/routes/" + path + ".tsx", import.meta.url), "utf8");
  assert.ok(source.includes('href: "https://raipurdeal.com/' + path + '"'));
}
console.log("Homepage critical image, manual carousel, no blocking remote fonts, lazy below-fold image and policy canonical checks passed.");
