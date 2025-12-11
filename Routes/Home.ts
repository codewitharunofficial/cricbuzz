import express from "express";
import chromium from "@sparticuz/chromium";
import { load } from "cheerio";

let puppeteer;

if (process.env.NODE_ENV === "production") {
  puppeteer = await import("puppeteer-core");
} else {
  puppeteer = await import("puppeteer");
}

type MatcheCarousal = {
  title: string | undefined;
  match: Array<match>;
};

type match = {
  flag: string | undefined;
  country: string | undefined;
  score: string | undefined;
};

const router = express.Router();

router.get("/home", async (req, res) => {
  try {
    const browser = await puppeteer.launch({
      args:
        process.env.NODE_ENV === "production"
          ? chromium.args
          : puppeteer.defaultArgs(),
      executablePath:
        process.env.NODE_ENV === "production"
          ? await chromium.executablePath()
          : puppeteer.executablePath(),
      headless: process.env.NODE_ENV === "production" ? false : true,
    });

    const page = await browser.newPage();

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
    );
    await page.setExtraHTTPHeaders({
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      Referer: "https://google.com",
      "Accept-Language": "en-US,en;q=0.9",
    });

    await page.goto("https://www.cricbuzz.com/", { waitUntil: "networkidle0" });

    await page.screenshot({ path: "screenshot.png" });

    const html = await page.content();

    if (html) {
      const $ = load(html);

      const MatchesCarousal: Array<MatcheCarousal> = [];

      let match_details: Array<match>;

      $("div.carousal-item").each((i, car) => {
        if ($(car).find("div.shadow")) {
          const title = $(car)
            .find("div.shadow")
            .find("span.text-xs")
            .text()
            .trim();

          $(car)
            .find("div.flex")
            .find("div.flex")
            .each((x, match) => {
              console.log("Children: ", match.tagName);
              const smallFlag = $(match).find("img").attr("src");
              const flagCountry = $(match).find("span.block").text().trim();
              const score = $(match).find("span.truncate").text().trim();

              if (flagCountry && score) {
                match_details = match_details?.push({
                  flag: smallFlag,
                  country: flagCountry,
                  score: score,
                });
              }
            });
          const status = $(car)
            .find("div.shadow")
            .find("a")
            .find("span.text-cbLive")
            .text()
            .trim();
          if (match_details?.length > 0) {
            MatchesCarousal.push({
              title: title,
              match: match_details,
            });
          }
        }
      });

      res.status(200).send({ success: true, matches: MatchesCarousal });
    }
  } catch (error) {
    console.log(error);
  }
});

export default router;
