import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const output = resolve("dist");
const temporaryRoot = resolve("dist-ssr");
await mkdir(temporaryRoot, { recursive: true });
const serverOutput = await mkdtemp(resolve(temporaryRoot, "render-"));

try {
  await build({
    build: {
      ssr: "src/seo/prerender.tsx",
      outDir: serverOutput,
      copyPublicDir: false,
    },
  });

  const {
    deputyRedirects, entryMetadata, metadataHtml, pageMetadata, privatePages, publicPages, renderPage, siteOrigin,
  } = await import(pathToFileURL(resolve(serverOutput, "prerender.js")).href);
  const template = await readFile(resolve(output, "index.html"), "utf8");
  if (!template.includes("<!-- page-metadata -->") || !template.includes('<div id="root"></div>')) {
    throw new Error("The HTML template is missing the prerender placeholders.");
  }

  async function writePage(file, metadata, content = "") {
    const target = resolve(output, file);
    const html = template
      .replace("<!-- page-metadata -->", () => metadataHtml(metadata))
      .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, html);
  }

  for (const metadata of publicPages) {
    const path = metadata.path;
    await writePage(`.${path === "/" ? "" : path}/index.html`, metadata, renderPage(path));
  }
  for (const path of Object.keys(privatePages)) {
    await writePage(`.${path}/index.html`, pageMetadata(path));
  }
  await writePage("404.html", pageMetadata("/404"), renderPage("/404"));
  await writePage("news-entry.html", entryMetadata("/news"));
  await writePage("event-entry.html", entryMetadata("/events"));
  await writePage("business-entry.html", { ...entryMetadata("/business-directory"), noindex: true });

  const sitemap = publicPages.map(({ path }) => `  <url><loc>${new URL(path, siteOrigin).href}</loc></url>`);
  await writeFile(resolve(output, "sitemap.xml"), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemap,
    "</urlset>",
    "",
  ].join("\n"));
  await writeFile(resolve(output, "robots.txt"), [
    "User-agent: *",
    "Allow: /",
    "",
    "User-agent: OAI-SearchBot",
    "Allow: /",
    "",
    `Sitemap: ${siteOrigin}/sitemap.xml`,
    "",
  ].join("\n"));

  const redirectsFile = resolve(output, "_redirects");
  const redirects = await readFile(redirectsFile, "utf8");
  await writeFile(redirectsFile, `${deputyRedirects.join("\n")}\n${redirects}`);
  console.log(`Generated ${publicPages.length} indexable pages and sitemap.xml.`);
} finally {
  await rm(serverOutput, { recursive: true, force: true });
}
