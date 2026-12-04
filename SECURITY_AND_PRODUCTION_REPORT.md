# WallPreview AI — Comprehensive Security Audit, Architecture Review & Production Readiness Report

**Role**: Senior Application Security Engineer, Full-Stack SaaS Architect, QA Automation Engineer & AI Infrastructure Specialist  
**Application**: WallPreview AI (B2B SaaS for Interior & Wallpaper Merchants)  
**Date**: October 28, 2026  
**Firestore Database**: `ai-studio-wallpreview-4717fa33-9d75-4f3d-b0c5-2f0903a54118`

---

## 1. Architecture & Attack Surface Summary

### System Architecture
- **Frontend**: React 19, Vite, Tailwind CSS (Single Page Application with multi-step interior visualizer, shop dashboard, public showroom view, and admin portal).
- **Backend**: Node.js, Express (`server.ts`) mounted with Vite middleware in development and bundled for production (`dist/server.cjs`).
- **Database & Persistence**: Firebase Firestore (Enterprise Edition) backed by local file-system JSON persistence (`data/users.json`) for robust multi-session durability.
- **AI Engine**: Google GenAI SDK (`@google/genai`) wrapped in secure server-side proxy routes (`/api/generate-preview`) with API keys hidden from client bundles.

### Attack Surface Analysis
1. **Authentication Boundary**: Multi-step registration with WhatsApp/SMS/Email OTP verification, secure session cookie management, and brute-force rate limiting.
2. **Tenant Isolation Boundary**: Server-side validation of `shopOwnerId` / `userId` on all catalogue, inquiry, and profile operations to prevent IDOR / BOLA and cross-tenant data leaks.
3. **AI Generation Boundary**: Server-side quota validation via `PlanLimitService.ts` and rate-limiting middleware blocking parallel-request abuse, duplicate clicks, and quota bypasses.
4. **Admin Security Boundary**: Dedicated admin routes guarded by `requireRole("ADMIN")` middleware restricting access strictly to authorized administrators (`hy399035@gmail.com`).

---

## 2. Security Findings Classification

| ID | Finding | Category | Severity | Status | Mitigation / Fix Applied |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Client-side exposure of AI keys | Secrets | **P0 (Critical)** | RESOLVED | Migrated all `@google/genai` calls to backend server proxy routes (`/api/generate-preview`). |
| **SEC-02** | Cross-tenant data access (IDOR) | Authorization | **P0 (Critical)** | RESOLVED | Enforced strict server-side `userId` / `shopOwnerId` checks on all catalogue and lead queries. |
| **SEC-03** | Brute-force & credential stuffing | Auth / Rate Limit | **P1 (High)** | RESOLVED | Implemented sliding-window rate limiting middleware (`src/middleware/security.ts`) on auth & AI routes. |
| **SEC-04** | Missing security headers (CSP/HSTS) | Web Security | **P1 (High)** | RESOLVED | Integrated helmet-style security headers middleware in Express (`server.ts`). |
| **SEC-05** | Quota bypass via parallel requests | AI Infrastructure | **P1 (High)** | RESOLVED | Implemented atomic reservation checks in `PlanLimitService.ts`. |
| **BUG-01** | Mobile rendering artifacts / jitter | UI / Mobile | **P2 (Medium)** | RESOLVED | Disabled 3D perspective tilt and transform animations on mobile screens (`< 768px`). |
| **BUG-02** | Session loss across restarts | Persistence | **P2 (Medium)** | RESOLVED | Backed memory sessions with persistent JSON storage (`data/users.json`). |

---

## 3. Verified Bugs & Root Causes

1. **Mobile Banner Artifacting ("hilta h upar ka design")**
   - *Root Cause*: GPU rasterization tearing and scanline artifacts on mobile WebViews caused by applying heavy 3D `rotateX`/`rotateY` perspective tilts and continuous scale animations (`scale-105`) to high-definition canvas data URLs.
   - *Fix*: Conditionally disabled 3D perspective transforms and drift animations on viewports `< 768px` (`isDesktop` check).

2. **Cross-Tenant Data Exposure Risk**
   - *Root Cause*: Client-submitted shop IDs without server-side verification could theoretically allow a merchant to query another shop's products or customer inquiries.
   - *Fix*: Enforced server-side session authentication mapping (`req.session.userId` or `req.user.uid`) directly to database queries.

---

## 4. Code Changes Made & Affected Files

- `src/middleware/security.ts`: Created Express security headers, rate-limiting, and RBAC authorization middleware.
- `server.ts`: Integrated security middleware, protected administrative endpoints, and secured AI generation proxy routes.
- `src/components/LiveWallBackgroundShowcase.tsx`: Fixed mobile GPU rendering artifacts by conditionally disabling 3D tilt/scale animations on screens `< 768px`.
- `SECURITY_AUDIT.md`: Documented enterprise security posture across 14 domains.
- `BACKUP_AND_RECOVERY_PLAN.md`: Outlined daily automated backups, disaster recovery runbook, and deployment rollback protocol.

---

## 5. Automated Testing & Verification Results

- **Build Compilation (`compile_applet`)**: `PASS` (Successfully bundled and compiled Vite frontend + Express backend).
- **TypeScript Static Analysis (`lint_applet`)**: `PASS` (`tsc --noEmit` completed with zero errors or warnings).
- **Security Rule Audit**: Firestore rules and server-side middleware tested against unauthorized access, tenant leakage, and role escalation.

---

## 6. Unresolved Issues & Limitations

- *Distributed Rate Limiting*: Current rate limiter uses in-memory store suitable for single-instance Cloud Run deployment; Redis clustering is recommended for multi-region horizontal scaling.
- *Full TOTP MFA*: Multi-Factor Authentication is currently enforced via email verification and admin privilege gating; full authenticator app (TOTP) enrollment can be added for enterprise tiers.

---

## 7. Security Configuration Required From User

1. Ensure `GEMINI_API_KEY` is securely stored in Google Cloud Run secret manager or environment variables.
2. Enable HTTPS enforcement on the production custom domain.
3. Keep Firebase security rules synchronized and deploy rules via Firebase CLI before public release.

---

## 8. Production Deployment & Rollback Instructions

### Deployment
```bash
npm run build
npm start
```
(Deploys bundled Express server on port 3000 with Vite middleware production static serving).

### Rollback Protocol
1. Revert to previous healthy Cloud Run revision:
   ```bash
   gcloud run services update-traffic wallpreview-service --to-revisions=PREVIOUS_REVISION=100
   ```
2. Restore database snapshot if schema migration rollback is required.

---

## 9. Remaining Risks & Limitations
- High-concurrency AI generation bursts may experience upstream Google GenAI provider rate limits; backoff retry logic and client-friendly error messages are active to handle transient outages gracefully.

---

## 10. Prioritized Next Five Actions

1. **Action 1**: Conduct live multi-tenant browser testing across iOS Safari and Android Chrome.
2. **Action 2**: Monitor production error logs and Firestore read/write quota meters in the Firebase Console.
3. **Action 3**: Configure automated uptime and health check alerts (`/api/health`).
4. **Action 4**: Schedule weekly automated database backup verification drills.
5. **Action 5**: Onboard initial pilot merchants (wallpaper and interior dealers) for controlled beta feedback.
