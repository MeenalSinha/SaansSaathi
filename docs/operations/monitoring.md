# Production Monitoring & Alerting Guide

**Project:** SaansSaathi
**Scope:** Observability, Telemetry, Cloud Monitoring, Cloud Logging, and Alert Policies

---

## 1. Monitoring Stack

- **Log Aggregator:** Google Cloud Logging (structured JSON format with correlation IDs, tenant IDs, and latency metadata).
- **Metrics & Dashboards:** Google Cloud Monitoring.
- **Frontend Observability:** Vercel Analytics + Core Web Vitals.
- **Database Telemetry:** Supabase Dashboard (Postgres performance, pool exhaustion, slow queries).

---

## 2. Key Service Level Indicators (SLIs) & Objectives (SLOs)

| Metric | Target (SLO) | Measurement Query / Source | Alert Threshold |
|---|---|---|---|
| **API Availability** | 99.5% monthly | Cloud Run `request_count` (non-5xx / total) | Error rate > 1.0% over 5m window |
| **Core API Latency (p95)** | < 1,500 ms (cached) | Cloud Run `request_latencies` (percentile 95) | p95 > 2,000 ms over 5m window |
| **Upstream CPCB Latency** | < 3,000 ms | Cloud Logging custom metric `cpcb_request_duration_ms` | p95 > 4,000 ms |
| **Supabase DB Health** | Ready (HTTP 200) | Uptime check on `/api/v1/health/ready` | 2 consecutive check failures |
| **Frontend FCP (p75)** | < 2,500 ms | Vercel Core Web Vitals | FCP > 3,000 ms |

---

## 3. Production Alerting Policies (GCP Cloud Monitoring)

### Alert 1: High Backend Error Rate (P1 - Critical)
- **Condition:** `run.googleapis.com/request_count` with `response_code_class = "5xx"` > 5% for 3 minutes.
- **Notification:** Email / Slack on-call webhook.
- **Action:** Check Cloud Logging for stack traces; initiate rollback if correlated with a new revision.

### Alert 2: Database Connection Pool Exhaustion (P1 - Critical)
- **Condition:** `/api/v1/health/ready` probe returns HTTP 503 for 2 consecutive minutes.
- **Notification:** PagerDuty / On-call SMS.
- **Action:** Inspect Supabase transaction pooler client connections; increase pool size or restart stalled backend instances.

### Alert 3: Upstream CPCB Unavailability (P2 - Warning)
- **Condition:** Log metric `app.cpcb.client` status = 500 or timeout count > 10 in 10 minutes.
- **Notification:** Slack `#saansaathi-ops`.
- **Action:** Verify CPCB portal status at `airquality.cpcb.gov.in`; verify cached data is being served.

---

## 4. Structured Log Hygiene & Privacy Verification

All backend logs strictly conform to `app/core/logging.py`:
- Correlation ID (`request_id`) stamped on every entry.
- IP addresses are never logged.
- User passwords, refresh tokens, and JWT credentials are automatically scrubbed via logging filters.
- Coordinates are logged only up to 2 decimal places.
