import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const SITE_ORIGIN = "https://seumnote.vercel.app";
const SITE_NAME = "세움노트 (SeumNote)";
const ORG_NAME = "세움노트 (트리니티)";

function loadArticles() {
  const tsPath = path.join(ROOT, "src", "data", "seoArticles.ts");
  const raw = fs.readFileSync(tsPath, "utf8");
  const startIdx = raw.indexOf("export const SEUM_SEO_ARTICLES");
  if (startIdx === -1) {
    throw new Error("Could not locate SEUM_SEO_ARTICLES in src/data/seoArticles.ts");
  }
  const jsBody = raw
    .slice(startIdx)
    .replace(/export const SEUM_SEO_ARTICLES\s*:\s*SeoArticle\[\]\s*=/, "globalThis.ARTICLES =");
  const context = {};
  vm.runInNewContext(jsBody, context);
  if (!Array.isArray(context.ARTICLES) || context.ARTICLES.length === 0) {
    throw new Error("Failed to parse SEUM_SEO_ARTICLES");
  }
  return context.ARTICLES;
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
}

function renderPage(template, opts) {
  const url = `${SITE_ORIGIN}${opts.route === "/" ? "/" : opts.route}`;
  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(opts.title)}</title>`);
  html = html.replace(
    /<meta\s+name="title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="title" content="${escapeAttr(opts.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeAttr(opts.description)}" />`
  );
  if (opts.keywords) {
    html = html.replace(
      /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/,
      `<meta name="keywords" content="${escapeAttr(opts.keywords)}" />`
    );
  }
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:type" content="${escapeAttr(opts.ogType || "website")}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeAttr(url)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeAttr(opts.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeAttr(opts.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:url" content="${escapeAttr(url)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeAttr(opts.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeAttr(opts.description)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeAttr(url)}" />`
  );

  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">\n${safeJsonLd(opts.jsonLd)}\n    </script>`
  );

  if (opts.noscriptHtml) {
    html = html.replace(
      /<noscript>[\s\S]*?<\/noscript>/,
      `<noscript>\n${opts.noscriptHtml}\n    </noscript>`
    );
  }

  return html;
}

function writeOut(relHtmlPath, content) {
  const fullPath = path.join(DIST_DIR, relHtmlPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

function main() {
  const indexPath = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(indexPath)) {
    throw new Error("dist/index.html not found. Run vite build first.");
  }
  const template = fs.readFileSync(indexPath, "utf8");
  const articles = loadArticles();

  const breadcrumbHome = {
    "@type": "ListItem",
    position: 1,
    name: "홈",
    item: `${SITE_ORIGIN}/`,
  };

  const staticSections = [
    {
      outFile: "features.html",
      route: "/features",
      title: `주요 기능 | ${SITE_NAME}`,
      description:
        "세움터(e-AIS) 보완 공문 공종별 체크리스트 분할, 비회원 협력사 보안 업로드 링크, 도면 버전 관리 및 세움터 제출용 A4 조치결과표 PDF 자동 생성 기능 안내.",
      heading: "세움노트 주요 기능",
    },
    {
      outFile: "workflow.html",
      route: "/workflow",
      title: `업무 프로세스 | ${SITE_NAME}`,
      description:
        "세움터 보완 공문 접수부터 협력사·건축주 서류 수합, 도서 검토 승인, A4 조치결과표 출력까지 3단계 건축 인허가 보완 업무 프로세스를 확인하세요.",
      heading: "세움터 인허가 보완 3단계 업무 프로세스",
    },
    {
      outFile: "pricing.html",
      route: "/pricing",
      title: `요금제 안내 | ${SITE_NAME}`,
      description:
        "건축사사무소·설계업체를 위한 세움노트 요금제 안내. 신용카드 등록 없는 14일 무료 체험으로 비회원 서류 링크 및 A4 결과표 PDF 생성을 바로 시작하세요.",
      heading: "세움노트 요금제 안내",
    },
    {
      outFile: "faq.html",
      route: "/faq",
      title: `자주 묻는 질문 | ${SITE_NAME}`,
      description:
        "협력사 회원가입 필요 여부, PDF/DWG 도면 업로드 용량, 도면 버전(v1·v2) 관리, 세움터 호환 A4 조치결과표 출력 등 세움노트 자주 묻는 질문 모음.",
      heading: "세움노트 자주 묻는 질문 (FAQ)",
    },
  ];

  for (const sec of staticSections) {
    const html = renderPage(template, {
      route: sec.route,
      title: sec.title,
      description: sec.description,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${SITE_ORIGIN}${sec.route}`,
            name: sec.title,
            description: sec.description,
            url: `${SITE_ORIGIN}${sec.route}`,
            inLanguage: "ko-KR",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              breadcrumbHome,
              {
                "@type": "ListItem",
                position: 2,
                name: sec.heading,
                item: `${SITE_ORIGIN}${sec.route}`,
              },
            ],
          },
        ],
      },
      noscriptHtml: `      <main style="max-width:860px;margin:40px auto;padding:20px;font-family:sans-serif;line-height:1.7;color:#0f172a;">
        <h1>${escapeHtml(sec.heading)} | ${escapeHtml(SITE_NAME)}</h1>
        <p>${escapeHtml(sec.description)}</p>
        <p><a href="/">세움노트 홈으로</a> · <a href="/guide">실무 매거진 보기</a></p>
      </main>`,
    });
    writeOut(sec.outFile, html);
  }

  // /guide index page
  const guideTitle = `건축 인허가·세움터 실무 매거진 | ${SITE_NAME}`;
  const guideDesc =
    "세움터(e-AIS) 보완 통보 5대 빈출 유형, 사용승인 준공 서류, 용도변경 체크리스트, 가설건축물 신고 및 전기안전관리자 직무고시 실무 가이드 아카이브.";
  const guideHtml = renderPage(template, {
    route: "/guide",
    title: guideTitle,
    description: guideDesc,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          "@id": `${SITE_ORIGIN}/guide`,
          name: guideTitle,
          description: guideDesc,
          url: `${SITE_ORIGIN}/guide`,
          inLanguage: "ko-KR",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: articles.map((art, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: `${SITE_ORIGIN}/guide/${art.slug}`,
              name: art.title,
            })),
          },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            breadcrumbHome,
            {
              "@type": "ListItem",
              position: 2,
              name: "실무 매거진",
              item: `${SITE_ORIGIN}/guide`,
            },
          ],
        },
      ],
    },
    noscriptHtml: `      <main style="max-width:860px;margin:40px auto;padding:20px;font-family:sans-serif;line-height:1.7;color:#0f172a;">
        <h1>${escapeHtml(guideTitle)}</h1>
        <p>${escapeHtml(guideDesc)}</p>
        <ul>
${articles.map((art) => `          <li><a href="/guide/${escapeAttr(art.slug)}">${escapeHtml(art.title)}</a> — ${escapeHtml(art.summary)}</li>`).join("\n")}
        </ul>
      </main>`,
  });
  writeOut("guide.html", guideHtml);

  // /guide/:slug pages
  for (const art of articles) {
    const route = `/guide/${art.slug}`;
    const pageUrl = `${SITE_ORIGIN}${route}`;
    const pageTitle = `${art.title} | ${SITE_NAME}`;
    const html = renderPage(template, {
      route,
      ogType: "article",
      title: pageTitle,
      description: art.summary,
      keywords: art.tags.join(", "),
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            "@id": `${pageUrl}#article`,
            headline: art.title,
            description: art.summary,
            datePublished: art.date,
            dateModified: art.date,
            keywords: art.tags.join(", "),
            mainEntityOfPage: pageUrl,
            image: `${SITE_ORIGIN}/og-image.png`,
            inLanguage: "ko-KR",
            author: {
              "@type": "Organization",
              name: art.author,
            },
            publisher: {
              "@type": "Organization",
              name: ORG_NAME,
              url: `${SITE_ORIGIN}/`,
              logo: {
                "@type": "ImageObject",
                url: `${SITE_ORIGIN}/favicon.svg`,
              },
            },
          },
          {
            "@type": "FAQPage",
            "@id": `${pageUrl}#faq`,
            mainEntity: art.faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: {
                "@type": "Answer",
                text: f.a,
              },
            })),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              breadcrumbHome,
              {
                "@type": "ListItem",
                position: 2,
                name: "실무 매거진",
                item: `${SITE_ORIGIN}/guide`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: art.title,
                item: pageUrl,
              },
            ],
          },
        ],
      },
      noscriptHtml: `      <article style="max-width:860px;margin:40px auto;padding:20px;font-family:sans-serif;line-height:1.7;color:#0f172a;">
        <nav aria-label="breadcrumb"><a href="/">홈</a> &gt; <a href="/guide">실무 매거진</a></nav>
        <h1>${escapeHtml(art.title)}</h1>
        <p>${escapeHtml(art.summary)}</p>
${art.content.map((sec) => `        <section><h2>${escapeHtml(sec.heading)}</h2><p>${escapeHtml(sec.body)}</p></section>`).join("\n")}
        <section>
          <h2>자주 묻는 질문</h2>
${art.faqs.map((f) => `          <div><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></div>`).join("\n")}
        </section>
      </article>`,
    });
    writeOut(path.join("guide", `${art.slug}.html`), html);
  }

  console.log(`[SeumNote prerender] Generated ${staticSections.length + 1 + articles.length} static SEO pages.`);
}

main();
