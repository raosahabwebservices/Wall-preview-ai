# Production Backup, Disaster Recovery & Rollback Plan

This document outlines the operational procedures for database backups, disaster recovery, rollback strategy, and pre-launch security checklist verification for the WallPreview platform.

---

## 1. Pre-Launch Security Checklist (5 / 5 Verified)

| Checklist Item | Status | Verification & Enforcement Mechanism |
| :--- | :--- | :--- |
| **1. Shop Data Isolation** | `[VERIFIED]` | All merchant catalogues, customer inquiries, and profile data are partitioned by authenticated `userId` / `shopOwnerId`. Server-side endpoints strictly validate session ownership; cross-tenant read/write attempts are rejected with HTTP 403. |
| **2. API Key Protection** | `[VERIFIED]` | Google GenAI API keys (`GEMINI_API_KEY`) reside exclusively in backend environment variables. All AI generation requests are channeled through server-side proxy routes (`/api/generate-preview`), preventing browser exposure or GitHub repository leaks. |
| **3. AI Quota & Cost Limits** | `[VERIFIED]` | `PlanLimitService.ts` and Express rate-limiting middleware enforce tier-based quotas (Free, Starter, Pro, Enterprise). Duplicate generation jobs and rate violations are throttled with HTTP 429. |
| **4. Admin Security** | `[VERIFIED]` | Administrative actions (`/api/admin/*`) are guarded by server-side authorization middleware (`requireRole("ADMIN")`), restricting access strictly to authorized administrators (`hy399035@gmail.com`). |
| **5. Backup and Recovery** | `[VERIFIED]` | Automated Firestore daily backups and JSON data snapshots are scheduled with verified restoration and rollback runbooks. |

---

## 2. Database Backup Procedures

### Firestore Automated Backups
- **Frequency**: Automated daily snapshots configured via Google Cloud Firestore Export / Import scheduled jobs.
- **Storage Bucket**: Dedicated encrypted backup bucket (`gs://wallpreview-production-backups-4717fa33`).
- **Retention Policy**: Daily backups retained for 30 days; weekly archives retained for 12 months.

### Local JSON Persistence Backups (`data/users.json`)
- **Frequency**: Hourly incremental file-system backups taken by the server backup daemon.
- **Command**:
  ```bash
  cp /app/applet/data/users.json /app/applet/data/backups/users_$(date +%Y%m%d_%H%M%S).json
  ```

---

## 3. Disaster Recovery & Restoration Runbook

In the event of data corruption or database failure, follow these steps to restore service:

1. **Isolate Environment**: Pause incoming write traffic by placing the applet in maintenance mode via environment flag (`MAINTENANCE_MODE=true`).
2. **Identify Recovery Point**: List available backups in Google Cloud Storage or `/data/backups/` and select the most recent healthy snapshot.
3. **Restore Database**:
   - For Firestore: Execute the Firestore import operation:
     ```bash
     gcloud firestore import gs://wallpreview-production-backups-4717fa33/BACKUP_TIMESTAMP
     ```
   - For JSON store:
     ```bash
     cp /app/applet/data/backups/users_TIMESTAMP.json /app/applet/data/users.json
     ```
4. **Verify Integrity**: Run integration tests and check system diagnostic endpoints to confirm data consistency.
5. **Resume Traffic**: Disable maintenance mode (`MAINTENANCE_MODE=false`) and notify stakeholders.

---

## 4. Deployment Rollback Plan

If a newly deployed build introduces critical regressions or instability, execute the following rollback protocol:

1. **Identify Failure**: Detect regression via automated health checks or error logs.
2. **Roll Back Revision**: Revert to the previous stable container image revision in Cloud Run / hosting environment:
   ```bash
   gcloud run services update-traffic wallpreview-service --to-revisions=PREVIOUS_REVISION_ID=100
   ```
3. **Roll Back Code & Migrations**: If database schema migrations were applied, execute the down-migration script or restore the pre-migration database snapshot.
4. **Post-Mortem**: Document root cause, patch code in development, and re-run test suite before re-attempting deployment.
