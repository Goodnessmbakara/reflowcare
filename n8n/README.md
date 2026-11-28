# ReflowCare n8n Workflows (Dual-Mode)

Import all four workflow JSON files into n8n (**Workflows → Import from File**):

1. `01-burnout-watchdog.json` — Scans all 212 regions for 2-quarter burnout (`> 68`) and ED 4-hr (`< 70%`) crash risk.
2. `02-paired-load-supply-swap.json` — Computes net-£ and net-CO₂e positive patient-rebalance + supply-swap tickets with HMAC-signed Ward Ops approval links.
3. `03-po-blocker.json` — Intercepts duplicate purchase orders (e.g., 500 surgical kits) when sister-hospital surplus covers demand, gated by Pharmacist sign-off.
4. `04-cfo-sdg12-receipt.json` — Issues the tamper-evident CFO & SDG 12 financial + environmental receipt (`/app/receipt/[id]`).

### Required n8n environment variables
- `REFLOWCARE_API_URL` — Public URL of the FastAPI backend (e.g., `https://reflowcare-api.fly.dev`)
- `REFLOWCARE_SLACK_WEBHOOK_URL` — Optional Slack/WhatsApp relay webhook URL for alert delivery

When n8n is offline or webhooks are unconfigured, FastAPI `POST /api/automations/run` executes the same four outcomes via **`local_fallback`** and writes the same SHA-256 hash-chained audit ledger.
