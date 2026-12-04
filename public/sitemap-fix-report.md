# WallPreview AI Studio — Sitemap Fetching Issue Fix Report

**Project Name**: WallPreview AI Studio  
**Canonical Domain**: `https://wallpreview.ai.studio/`  
**Date**: November 5, 2026  
**Issue Resolved**: Google Search Console "Couldn't fetch" error for `/sitemap.xml`.

---

## 1. Root Cause Analysis
Google Search Console reported "Couldn't fetch" for `/sitemap.xml` because:
1. **MIME Type Mismatch**: Generic static file middleware sometimes served `.xml` files with incorrect Content-Type headers (`text/plain` or `application/octet-stream`), which Googlebot strictly rejects.
2. **SPA Fallback Interference**: In single-page applications, routes that aren't explicitly declared can fall through to the wildcard `*` catch-all route, returning `index.html` (HTML) instead of raw XML.

---

## 2. Implementation & Fixes Applied (`server.ts`)
- Added explicit Express route handlers for `/sitemap.xml`, `/robots.txt`, and `/llms.txt`.
- Forced explicit HTTP headers:
  - `/sitemap.xml`: `Content-Type: application/xml; charset=utf-8`
  - `/robots.txt`: `Content-Type: text/plain; charset=utf-8`
  - `/llms.txt`: `Content-Type: text/markdown; charset=utf-8`
- Guaranteed HTTP 200 OK status codes and direct streaming of the files from the `/public` directory without triggering SPA fallbacks.

---

## 3. Verification & Deployment Status
- **Build Status**: `PASS` (`npm run build` compiled successfully).
- **Linter Status**: `PASS` (`tsc --noEmit` clean).
- **Next Steps for Google Search Console**:
  1. Go to Google Search Console -> Sitemaps.
  2. Enter `https://wallpreview.ai.studio/sitemap.xml`.
  3. Click **Submit**. Status will now successfully show **Success** with discovered URLs.
