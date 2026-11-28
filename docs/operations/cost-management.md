# Production Cost Management & Capacity Planning

**Project:** SaansSaathi
**Deployment Target:** Delhi NCR Urban Families (10,000 Active Households Baseline)
**Currency:** USD & INR (1 USD = 86 INR)

---

## 1. Monthly Infrastructure Cost Model (Baseline 10,000 Households)

| Component | Provider & Tier | Estimated Monthly Cost | Notes |
|---|---|---|---|
| **Frontend Web App** | Vercel Pro Plan | \$20.00 (~₹1,720) | Unlimited edge invocations; custom domains |
| **Backend API Engine** | Google Cloud Run (asia-south1) | \$15.00 (~₹1,290) | Scale to zero; 512MiB RAM; ~2M requests/mo |
| **Database & Auth** | Supabase Pro Plan | \$25.00 (~₹2,150) | 8GB database space; 100k MAU Auth included |
| **GenAI Advisor** | Google Gemini 2.0 Flash API | \$12.00 (~₹1,032) | Pay-per-token; ~500k queries/mo with caching |
| **Air Quality Data (CPCB)** | data.gov.in / OGD India | \$0.00 (₹0) | Public open access API |
| **Weather & Forecast** | Open-Meteo API | \$0.00 (₹0) | Non-commercial open tier (<10k calls/day via cache) |
| **Container Registry & Artifacts** | Google Artifact Registry | \$1.50 (~₹129) | Storage for container image layers |
| **Secrets & Logging** | Google Secret Manager & Cloud Logging | \$2.50 (~₹215) | First 50GB logs free tier |
| **Total Estimated Cost** | | **~\$76.00 / month (~₹6,536 / mo)** | **High efficiency: ~₹0.65 per household per month** |

---

## 2. Cost Optimization Mechanisms Implemented

1. **Environmental Caching:** 15-minute in-memory LRU cache on backend reduces CPCB upstream calls by >90%.
2. **Deterministic Fallbacks:** Common environmental questions answered via deterministic rule evaluation, saving Gemini API tokens.
3. **Cloud Run Scale-to-Zero:** Min instances set to 0 during nighttime hours (01:00–05:00 IST), eliminating idle compute costs.
4. **Coordinate Decimal Truncation:** Rounding to 2 decimal places clusters nearby household requests into identical cache keys.
