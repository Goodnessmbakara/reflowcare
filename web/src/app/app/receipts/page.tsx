"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ReceiptDocument, type ReceiptModel } from "@/components/brand/ReceiptDocument";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from "@/components/brand/PageStates";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { AuditEvent } from "@/lib/models";
import { useAssumptions } from "@/lib/assumptions-context";
import { useSite } from "@/lib/site-context";
import { co2FromEco } from "@/lib/format";
import { formatSwapRoute } from "@/lib/snapshot-data";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const LAYER =
  "Money uses published hospital unit costs. Power, water, and carbon use the editable factors in Unit costs. Estimates and issued receipts stay labelled separately.";

export default function ReceiptsPage() {
  const { site } = useSite();
  const { assumptions, setOpen } = useAssumptions();
  const [issued, setIssued] = useState<ReceiptModel[]>([]);
  const [estimate, setEstimate] = useState<ReceiptModel | null>(null);
  const [selected, setSelected] = useState<string>("estimate");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hospital, setHospital] = useState(site.iso3);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [audit, simulation] = await Promise.all([
        api.audit(80).catch(() => [] as AuditEvent[]),
        api.simulate({
          iso3: hospital,
          rebalance_pct: 25,
          los_target_days: 5.5,
          vacancy_reduction_pct: 2,
          assumptions,
          commit: false,
        }),
      ]);
      const ids = receiptIds(audit as AuditEvent[]);
      const documents = (
        await Promise.all(
          ids.map(async (id) => {
            try {
              const data = (await api.receipt(id)) as Record<string, unknown>;
              if (String(data.mode || "") === "synthetic") return null;
              if (String(data.iso3 || "").toUpperCase() !== hospital) return null;
              return toReceipt(data);
            } catch {
              return null;
            }
          }),
        )
      ).filter((item): item is ReceiptModel => Boolean(item));
      setIssued(documents);
      setEstimate(estimateFrom(simulation as Record<string, unknown>, hospital));
      setSelected((current) => {
        if (documents.some((doc) => doc.documentId === current)) return current;
        return documents[0]?.documentId || "estimate";
      });
      setError(null);
    } catch {
      setError("Receipts did not load.");
    } finally {
      setLoading(false);
    }
  }, [assumptions, hospital]);

  useEffect(() => {
    void load();
  }, [load]);

  const active =
    issued.find((doc) => doc.documentId === selected) ||
    (selected === "estimate" ? estimate : issued[0] || estimate);

  const list = useMemo(() => {
    const rows = issued.map((doc) => ({ id: doc.documentId, label: doc.institution, stamp: doc.stamp, when: doc.issuedAt }));
    if (estimate) rows.push({ id: "estimate", label: `${estimate.institution} estimate`, stamp: "Estimate", when: estimate.issuedAt });
    return rows;
  }, [estimate, issued]);

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="Receipts"
          lede="A simple record of what was saved — money, electricity, water, and carbon — written so a finance lead can read it in one sitting."
        />
        <div className="mb-8 flex flex-wrap items-end gap-4">
          <label className="block w-full max-w-xs">
            <span className="text-sm font-semibold text-muted">Country</span>
            <input
              className="field mt-2"
              value={hospital}
              onChange={(event) => setHospital(event.target.value.toUpperCase())}
              aria-label="Country code"
            />
          </label>
          <button type="button" className="text-sm font-semibold text-action" onClick={() => setOpen(true)}>
            Edit unit costs
          </button>
        </div>
      </div>

      {loading ? <LoadingBlock label="Loading receipts…" /> : null}
      {!loading && error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}

      {!loading && !error ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(220px,28%)_minmax(0,1fr)]">
          <div className="no-print">
            {issued.length === 0 ? (
              <EmptyBlock
                title="No receipts issued yet"
                lede="A draft estimate sits on the right. It is a picture of the savings, not a bill."
              />
            ) : null}
            <ul className={issued.length === 0 ? "mt-4" : ""}>
              {list.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item.id)}
                    className={cn(
                      "flex h-12 w-full items-center justify-between gap-2 border-b border-hairline px-2 text-left text-base",
                      selected === item.id ? "bg-teal-wash text-reflow-teal" : "text-ink",
                    )}
                  >
                    <span className="truncate">{item.stamp === "Estimate" ? "Draft estimate" : item.id}</span>
                    <span className="text-sm text-muted">{item.stamp}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            {active ? <ReceiptDocument receipt={active} /> : null}
            <div className="no-print mt-6 flex flex-wrap gap-4">
              <Button onClick={() => window.print()}>Print receipt</Button>
              {active && active.stamp === "Issued" ? (
                <a
                  className="inline-flex h-10 items-center text-sm font-semibold text-action"
                  href={`/api/receipt/${active.documentId.replace(/^RC-/, "")}/markdown`}
                >
                  Export markdown
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function receiptIds(events: AuditEvent[]) {
  const ids = new Set<string>();
  for (const event of events) {
    const id = event.detail?.receipt_id;
    if (typeof id === "string" && id) ids.add(id);
  }
  return [...ids];
}

function toReceipt(data: Record<string, unknown>): ReceiptModel {
  const id = String(data.id || data.run_id || "receipt");
  const role = data.issued_by_role as Role | undefined;
  return {
    institution: `${String(data.country_name || data.iso3 || "Hospital")} · ${String(data.iso3 || "")}`,
    documentId: id.startsWith("RC-") ? id : `RC-${id}`,
    issuedAt: String(data.created_at || ""),
    approver: role ? ROLE_LABELS[role] : "Recorded approver",
    alertRef: data.mode ? `Run · ${String(data.mode)}` : "Automation run",
    fromTo:
      data.swap_hint && typeof data.swap_hint === "object"
        ? formatSwapRoute(
            (data.swap_hint as { donor?: string }).donor,
            (data.swap_hint as { receiver?: string }).receiver,
          )
        : null,
    money: Number(data.gbp_rescued ?? 0),
    kwh: Number(data.kwh ?? 0),
    liters: Number(data.liters ?? 0),
    co2: Number(data.co2e_tonnes ?? 0),
    stamp: data.mode === "synthetic" ? "Estimate" : "Issued",
    method: "Blocked bed-days are priced with the published unit cost. Electricity, water, waste, and carbon use the factors you can edit.",
    layerNote: LAYER,
  };
}

function estimateFrom(sim: Record<string, unknown>, iso3: string): ReceiptModel {
  const eco = (sim.eco || {}) as { kwh?: number; liters?: number; waste_kg?: number };
  const electricity = Number(eco.kwh || 0);
  const spread = [...((sim.regional_spread || []) as { name?: string; before_wait?: number }[])].sort(
    (a, b) => (b.before_wait || 0) - (a.before_wait || 0),
  );
  const from = spread[0]?.name;
  const to = spread[spread.length - 1]?.name;
  return {
    institution: iso3,
    documentId: "estimate",
    issuedAt: new Date().toISOString(),
    fromTo: from && to ? `${from} → ${to}` : null,
    money: Number(sim.gbp_saved || 0),
    kwh: electricity,
    liters: Number(eco.liters || 0),
    co2: co2FromEco(electricity, Number(eco.waste_kg || 0)),
    stamp: "Estimate",
    method: "A draft estimate, not a bill. Issued receipts appear here after a move or rescue is approved.",
    layerNote: LAYER,
  };
}
