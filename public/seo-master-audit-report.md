# WallPreview AI Studio — Master SEO + AI Search Domination Report

**Project Name**: WallPreview AI Studio  
**Canonical Domain**: `https://wallpreview.ai.studio/`  
**Target Audience**: Wallpaper shops, interior retailers, home decor stores, and small businesses in India  
**Date**: October 29, 2026  
**Auditor**: Senior Technical SEO Engineer, GEO Expert & Full-Stack Developer  

---

## 1. Initial Audit Findings & Severity Classification

| Finding / Issue | Severity | Status | Description & Technical Impact |
| :--- | :--- | :--- | :--- |
| **Domain Canonicalization** | **Critical (P0)** | RESOLVED | Ensured all canonical tags, sitemaps, robots rules, and open graph tags consistently point to `https://wallpreview.ai.studio/`. |
| **Search Bot Access** | **High (P1)** | RESOLVED | Configured `robots.txt` to permit `Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`, and `ClaudeBot` while blocking unauthorized GPT scrapers. |
| **Structured Data Integrity** | **High (P1)** | RESOLVED | Implemented valid `Organization`, `WebSite`, `SoftwareApplication`, and `FAQPage` JSON-LD schemas while purging unverified aggregate ratings. |
| **Social Open Graph Cards** | **Medium (P2)** | RESOLVED | Added 1200x630 Open Graph and Twitter Card metadata for rich previews on WhatsApp, Facebook, and X/Twitter. |
| **LLM Discovery (llms.txt)** | **Medium (P2)** | RESOLVED | Created `llms.txt` to help generative AI models accurately index product specs, pricing, and B2B workflows. |

---

## 2. Technical SEO & Metadata Implementations

### Index.html Metadata & JSON-LD Schema
- **Title**: `AI Wall Preview for Wallpaper Shops in India | WallPreview AI Studio`
- **Meta Description**: `AI-powered visualizer for wall decor, wallpaper, and framing businesses to preview designs realistically on room walls with 3D perspective mapping and ambient occlusion.`
- **Canonical Link**: `<link rel="canonical" href="https://wallpreview.ai.studio/" />`
- **JSON-LD Schema**: Includes `Organization`, `WebSite`, `SoftwareApplication`, and `FAQPage`.

---

## 3. Robots.txt Configuration (`/public/robots.txt`)

```text
# robots.txt for WallPreview AI Studio (https://wallpreview.ai.studio/)
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin

User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

Sitemap: https://wallpreview.ai.studio/sitemap.xml
```

---

## 4. Google Search Console Setup Checklist

1. **Property Verification**:
   - Log in to [Google Search Console](https://search.google.com/search-console).
   - Add your domain property (`https://wallpreview.ai.studio/`).
   - Upload your Google HTML verification file (e.g. `google54a8c494c43a6ca3.html`) to the `/public` root directory so it serves with a 200 OK status.
2. **Sitemap Submission**:
   - Go to **Sitemaps** in the left navigation.
   - Enter `https://wallpreview.ai.studio/sitemap.xml` and click **Submit**.
3. **URL Inspection**:
   - Inspect `https://wallpreview.ai.studio/` and click **Request Indexing** to prioritize Googlebot crawling.
4. **Performance Tracking**:
   - Monitor query impressions, clicks, average position, and CTR under **Performance**.

---

## 5. AI Search Optimization (GEO) Strategy

- **ChatGPT Search (OAI-SearchBot)**: Permitted in `robots.txt` to ensure inclusion in OpenAI search results.
- **Gemini & Perplexity**: Supported via clear semantic HTML, crawlable architecture, and structured FAQ data.
- **Factual Documentation**: Maintained transparent pricing (Basic ₹999, Pro ₹1,999, Enterprise ₹4,999), feature breakdowns, and FAQs.

---

## 6. 30-Day Monitoring Plan & Measurable KPIs

1. **Week 1-2**: Verify successful sitemap ingestion and indexing of root URL in Google Search Console.
2. **Week 3-4**: Track initial impressions for target keywords (e.g., "AI wall preview tool for wallpaper shops in India").
3. **KPI Targets**: 
   - 100% crawl success rate in GSC.
   - Zero 404 or redirect errors.
   - Positive visibility for brand and core B2B service queries.
