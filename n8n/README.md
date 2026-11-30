# ReflowCare n8n Workflows (Dual-Mode · Gmail)

## Local Docker

```bash
cd n8n
docker compose up -d
```

- UI: http://localhost:5678  
- Webhook base for FastAPI: `http://127.0.0.1:5678/webhook`  
- From inside the container, FastAPI on the host is `http://host.docker.internal:8000`
- Instance MCP (Cursor): `http://localhost:5678/mcp-server/http` — enabled via `N8N_MCP_ACCESS_ENABLED` / `N8N_MCP_MANAGED_BY_ENV` in `docker-compose.yml`. Add that URL under Cursor MCP (`~/.cursor/mcp.json`) and authenticate with OAuth or an API key.

## Import workflows

Import all four JSON files into n8n (**Workflows → Import from File**):

1. `01-burnout-watchdog.json` — Scans all 212 regions for 2-quarter burnout (`> 68`) and ED 4-hr (`< 70%`) crash risk, then emails the hospital lead via **Gmail**.
2. `02-paired-load-supply-swap.json` — Computes net-£ and net-CO₂e positive patient-rebalance + supply-swap tickets with HMAC-signed Ward Ops approval links emailed via **Gmail**.
3. `03-po-blocker.json` — Intercepts duplicate purchase orders (e.g., 500 surgical kits) when sister-hospital surplus covers demand, gated by Pharmacist sign-off over **Gmail**.
4. `04-cfo-sdg12-receipt.json` — Issues the tamper-evident CFO & SDG 12 financial + environmental receipt (`/app/receipt/[id]`) and emails the link via **Gmail**.

After import: connect a **Gmail OAuth2** credential on each Gmail node (same account is fine), set env vars below, activate the workflows, and copy the Production webhook URLs into `backend/.env`.

### Required n8n environment variables

| Variable | Purpose |
|---|---|
| `REFLOWCARE_API_URL` | FastAPI base URL (`http://host.docker.internal:8000` in Docker) |
| `REFLOWCARE_ALERT_EMAIL` | Inbox that receives watchdog / approval / receipt emails |

### FastAPI env (`backend/.env`)

```bash
N8N_WEBHOOK_BASE_URL=http://127.0.0.1:5678/webhook
N8N_WEBHOOK_SECRET=reflowcare-dev-secret
REFLOWCARE_PUBLIC_API_URL=http://127.0.0.1:8000
REFLOWCARE_PUBLIC_WEB_URL=http://localhost:3000
```

When n8n is offline or webhooks are unconfigured, FastAPI `POST /api/automations/run` executes the same four outcomes via **`local_fallback`** and writes the same SHA-256 hash-chained audit ledger.
