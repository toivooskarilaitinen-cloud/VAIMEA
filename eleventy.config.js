import { HtmlBasePlugin } from "@11ty/eleventy";
import { configureSocialCards } from "./scripts/social-cards.mjs";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  configureSocialCards(eleventyConfig);
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  eleventyConfig.addFilter("dateFi", (date) => {
    const d = new Date(date);
    return new Intl.DateTimeFormat("fi-FI", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Europe/Helsinki"
    }).format(d);
  });

  eleventyConfig.addFilter("dateIso", (date) => new Date(date).toISOString());

  eleventyConfig.addFilter("json", (value) => {
    return JSON.stringify(value).replace(/</g, "\\u003c");
  });

  eleventyConfig.addFilter("urlEncode", (value) => encodeURI(String(value)));

  eleventyConfig.addFilter("readingTime", (content) => {
    const text = String(content ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&(?:[a-z]+|#\\d+|#x[0-9a-f]+);/gi, " ")
      .replace(/\\s+/g, " ")
      .trim();
    const words = text ? text.split(" ").length : 0;
    return Math.max(1, Math.ceil(words / 200));
  });

  eleventyConfig.addFilter("categoryPosts", (posts, category) => {
    const normalizedCategory = String(category ?? "").toLocaleLowerCase("fi-FI");
    return posts.filter((post) => {
      const postCategory = post.data.category || "Kulttuuri";
      return postCategory.toLocaleLowerCase("fi-FI") === normalizedCategory;
    });
  });

  eleventyConfig.addFilter("storyTopic", (data) => {
    return data.sarkaNumber
      ? "SARKA / " + String(data.sarkaNumber).padStart(3, "0")
      : data.category || "Kulttuuri";
  });

  eleventyConfig.addFilter("sarkaNavigation", (posts, currentUrl) => {
    const index = posts.findIndex((post) => post.url === currentUrl);
    if (index === -1) return {};
    return { previous: posts[index - 1], next: posts[index + 1] };
  });

  eleventyConfig.addCollection("sarka", (collectionApi) => {
    const posts = collectionApi
      .getFilteredByTag("essee")
      .concat(collectionApi.getFilteredByTag("kolumni"))
      .filter((post) => post.data.sarkaNumber != null);
    const numbers = new Set();
    for (const post of posts) {
      const n = post.data.sarkaNumber;
      if (!Number.isInteger(n) || n < 1 || numbers.has(n)) {
        throw new Error("Sarkan osanumeron on oltava yksilöllinen positiivinen kokonaisluku: " + post.inputPath);
      }
      numbers.add(n);
    }
    return posts.sort((a, b) => a.data.sarkaNumber - b.data.sarkaNumber);
  });

  eleventyConfig.addFilter("recommendedPost", (posts, currentUrl, category) => {
    const current = posts.find((post) => post.url === currentUrl);
    if (!current) return null;

    const normalizedCategory = String(category || "Kulttuuri").toLocaleLowerCase("fi-FI");
    const sameCategory = posts.filter((post) => {
      if (post.url === currentUrl) return false;
      const postCategory = post.data.category || "Kulttuuri";
      return postCategory.toLocaleLowerCase("fi-FI") === normalizedCategory;
    });

    const olderInCategory = sameCategory.find((post) => post.date < current.date);
    if (olderInCategory) return olderInCategory;

    const newerInCategory = sameCategory.filter((post) => post.date > current.date).at(-1);
    if (newerInCategory) return newerInCategory;

    return posts.find((post) => post.url !== currentUrl && post.date < current.date)
      || posts.filter((post) => post.url !== currentUrl && post.date > current.date).at(-1)
      || null;
  });

  eleventyConfig.addCollection("esseet", (collectionApi) => {
    return collectionApi
      .getFilteredByTag("essee")
      .concat(collectionApi.getFilteredByTag("kolumni"))
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("uusimmatEsseet", (collectionApi) => {
    return collectionApi
      .getFilteredByTag("essee")
      .concat(collectionApi.getFilteredByTag("kolumni"))
      .sort((a, b) => b.date - a.date)
      .slice(0, 5);
  });

  eleventyConfig.addCollection("toisetTekstit", (collectionApi) => {
    return collectionApi
      .getFilteredByTag("toiset")
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("kirjat", (collectionApi) => {
    return collectionApi
      .getFilteredByTag("kirja")
      .sort((a, b) => b.date - a.date);
  });

  return {
    pathPrefix: "/",
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    },
    templateFormats: ["md", "njk", "html"]
  };
}
