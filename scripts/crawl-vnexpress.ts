import axios from "axios";
import * as cheerio from "cheerio";
import sharp from "sharp";
import { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } from "docx";

const TARGET_BASE_URL = "https://vietnam-travel-a.vercel.app";
const AUTHOR_NAME = "Quang Huy";

const HTTP_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
};

interface SourceFeed {
  url: string;
  defaultCategorySlug: string;
}

const SOURCE_FEEDS: SourceFeed[] = [
  { url: "https://vnexpress.net/du-lich/diem-den", defaultCategorySlug: "kham-pha" },
  { url: "https://vnexpress.net/du-lich/am-thuc", defaultCategorySlug: "am-thuc" },
  { url: "https://vnexpress.net/du-lich/dau-chan", defaultCategorySlug: "con-nguoi" },
  { url: "https://vnexpress.net/du-lich/tu-van", defaultCategorySlug: "kinh-nghiem" },
  { url: "https://vnexpress.net/du-lich/cam-nang", defaultCategorySlug: "kinh-nghiem" },
  { url: "https://vnexpress.net/du-lich", defaultCategorySlug: "van-hoa" },
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function inferCategorySlug(title: string, sapo: string, fallbackSlug: string): string {
  const text = `${title} ${sapo}`.toLowerCase();
  if (/(khách sạn|resort|homestay|lưu trú|nghỉ dưỡng|villa|bungalow)/.test(text)) return "luu-tru";
  if (/(lễ hội|di sản|đền|chùa|làng cổ|văn hóa|truyền thống|bảo tàng|di tích)/.test(text)) return "van-hoa";
  if (/(món|ẩm thực|đặc sản|nhà hàng|quán|phở|bún|bánh|cà phê|hải sản)/.test(text)) return "am-thuc";
  if (/(kinh nghiệm|bí kíp|lịch trình|cẩm nang|lưu ý|tư vấn|chi phí|vé máy bay)/.test(text)) return "kinh-nghiem";
  return fallbackSlug;
}

async function loginCms(baseUrl: string): Promise<string> {
  const res = await axios.post(
    `${baseUrl}/api/cms/login`,
    { username: "admin", password: "admin" },
    { headers: { "Content-Type": "application/json" }, timeout: 15000 }
  );

  const setCookie = res.headers["set-cookie"];
  if (!setCookie || setCookie.length === 0) {
    throw new Error("Dang nhap CMS that bai: khong nhan duoc cookie session.");
  }

  return setCookie.map((c) => c.split(";")[0]).join("; ");
}

async function fetchImageForDocx(imageUrl: string): Promise<{ buffer: Buffer; width: number; height: number } | null> {
  try {
    const res = await axios.get<ArrayBuffer>(imageUrl, {
      responseType: "arraybuffer",
      headers: { ...HTTP_HEADERS, Referer: "https://vnexpress.net/" },
      timeout: 15000,
    });
    const input = Buffer.from(res.data);
    const { data, info } = await sharp(input)
      .resize({ width: 1200, withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer({ resolveWithObject: true });

    // Quy doi kich thuoc hien thi trong Word (toi da ~600px chieu rong)
    const displayWidth = Math.min(600, info.width || 600);
    const displayHeight = Math.round((displayWidth * (info.height || 400)) / (info.width || 600));
    return { buffer: data, width: displayWidth, height: displayHeight };
  } catch {
    return null;
  }
}

async function collectArticleUrls(targetCount: number): Promise<Array<{ url: string; defaultCategorySlug: string }>> {
  const seen = new Set<string>();
  const collected: Array<{ url: string; defaultCategorySlug: string }> = [];
  const maxPagesPerFeed = 3;

  for (let page = 1; page <= maxPagesPerFeed && collected.length < targetCount * 2; page++) {
    for (const feed of SOURCE_FEEDS) {
      if (collected.length >= targetCount * 2) break;
      const pageUrl = page === 1 ? feed.url : `${feed.url}-p${page}`;
      try {
        const res = await axios.get<string>(pageUrl, { headers: HTTP_HEADERS, timeout: 15000 });
        const $ = cheerio.load(res.data);

        $("article.item-news a[href], .title-news a[href], h3.title-news a[href], h2.title-news a[href]").each((_, el) => {
          const href = $(el).attr("href")?.split("#")[0].split("?")[0];
          if (!href) return;
          if (!href.startsWith("https://vnexpress.net/") || !href.endsWith(".html")) return;
          if (/\/(video|podcast|infographics|anh)\//.test(href)) return;
          if (seen.has(href)) return;
          seen.add(href);
          collected.push({ url: href, defaultCategorySlug: feed.defaultCategorySlug });
        });
      } catch (err) {
        console.warn(`! Loi quet trang ${pageUrl}:`, err instanceof Error ? err.message : err);
      }
      await sleep(200);
    }
  }

  return collected;
}

async function buildDocxFromArticle(url: string, defaultCategorySlug: string) {
  const res = await axios.get<string>(url, { headers: HTTP_HEADERS, timeout: 15000 });
  const $ = cheerio.load(res.data);

  const title = $("h1.title-detail").first().text().trim();
  const sapo = $("p.description").first().text().trim();
  const $detail = $("article.fck_detail").first();

  if (!title || $detail.length === 0) return null;

  $detail.find("script, style, iframe, .box_embed_video, .list-news, .box-tinlienquanv2, .banner-ads, .ads").remove();

  const paragraphs: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun(title)],
    }),
  ];

  if (sapo && sapo.length > 20) {
    paragraphs.push(new Paragraph({ children: [new TextRun(sapo)] }));
  }

  let imageCount = 0;
  let textLength = 0;

  for (const node of $detail.children().toArray()) {
    const $node = $(node);

    if ($node.is("figure") || $node.find("img").length > 0) {
      if (imageCount >= 6) continue; // Giu dung luong file .docx gon nhe duoi gioi han Vercel
      const $img = $node.is("img") ? $node : $node.find("img").first();
      const rawSrc = $img.attr("data-src") || $img.attr("src") || "";
      if (!rawSrc || rawSrc.startsWith("data:")) continue;

      const imgData = await fetchImageForDocx(rawSrc);
      if (!imgData) continue;

      imageCount++;
      paragraphs.push(
        new Paragraph({
          children: [
            new ImageRun({
              data: imgData.buffer,
              transformation: { width: imgData.width, height: imgData.height },
              type: "jpg",
            }),
          ],
        })
      );

      const caption =
        $node.find("figcaption, p.Image").first().text().trim() ||
        $img.attr("alt")?.trim() ||
        "";
      if (caption && caption.length > 0 && caption.length < 145) {
        paragraphs.push(new Paragraph({ children: [new TextRun(caption)] }));
      }
      continue;
    }

    const text = $node.text().trim();
    if (!text) continue;
    if ($node.hasClass("author_mail") || ($node.is("p") && $node.css("text-align") === "right" && text.length < 40)) {
      continue;
    }

    textLength += text.length;
    if ($node.is("h2")) {
      paragraphs.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] }));
    } else if ($node.is("h3")) {
      paragraphs.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] }));
    } else {
      paragraphs.push(new Paragraph({ children: [new TextRun(text)] }));
    }
  }

  if (textLength < 200 || imageCount === 0) return null;

  const doc = new Document({ sections: [{ children: paragraphs }] });
  const docxBuffer = await Packer.toBuffer(doc);
  const categorySlug = inferCategorySlug(title, sapo, defaultCategorySlug);

  return { title, categorySlug, imageCount, docxBuffer };
}

async function uploadDocxToWebsite(
  baseUrl: string,
  cookieHeader: string,
  docxBuffer: Buffer,
  categorySlug: string,
  author: string
) {
  const form = new FormData();
  const blob = new Blob([new Uint8Array(docxBuffer)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  form.append("file", blob, `article-${Date.now()}.docx`);
  form.append("categorySlug", categorySlug);
  form.append("author", author);
  form.append("isHero", "false");
  form.append("isFeatured", "false");

  const res = await fetch(`${baseUrl}/api/import-word`, {
    method: "POST",
    headers: { Cookie: cookieHeader },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText.slice(0, 150)}`);
  }

  return await res.json();
}

async function main() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const targetLimit = limitArg ? Math.max(1, parseInt(limitArg.split("=")[1], 10)) : 20;

  console.log(`=== KEO ${targetLimit} BAI TU VNEXPRESS -> DOCX -> DAY LEN ${TARGET_BASE_URL} ===`);
  console.log(`Tac gia: ${AUTHOR_NAME}`);

  const cookieHeader = await loginCms(TARGET_BASE_URL);
  console.log("Dang nhap CMS thanh cong.");

  const candidates = await collectArticleUrls(targetLimit);
  console.log(`Thu thap duoc ${candidates.length} URL ung vien.`);

  let successCount = 0;
  let totalImages = 0;

  for (let i = 0; i < candidates.length && successCount < targetLimit; i++) {
    const item = candidates[i];
    try {
      const built = await buildDocxFromArticle(item.url, item.defaultCategorySlug);
      if (!built) {
        console.log(`  - Bo qua (khong du noi dung/anh): ${item.url}`);
        continue;
      }

      const uploaded = await uploadDocxToWebsite(
        TARGET_BASE_URL,
        cookieHeader,
        built.docxBuffer,
        built.categorySlug,
        AUTHOR_NAME
      );

      if (uploaded?.success) {
        successCount++;
        totalImages += built.imageCount;
        console.log(
          `[${successCount}/${targetLimit}] OK (${built.categorySlug} | ${built.imageCount} anh): ${built.title}`
        );
      } else {
        console.warn(`  ! API tra ve that bai:`, uploaded);
      }
    } catch (err) {
      console.warn(`  ! Loi xu ly ${item.url}:`, err instanceof Error ? err.message : err);
    }

    await sleep(400);
  }

  console.log("\n=== HOAN TAT ===");
  console.log(`Da day thanh cong: ${successCount}/${targetLimit} bai | Tong anh: ${totalImages}`);
}

main().catch((err) => {
  console.error("Loi nghiem trong:", err);
  process.exit(1);
});
