import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Pencil,
  Plus,
  Upload,
  Users,
} from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { WorkerDialog } from "@/components/app/WorkerDialog";
import { EmptyState, ErrorNote, friendlyError, Loading, PageHeader } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useContractorId } from "@/hooks/use-session";
import { downloadText, isoDate, money, showDate, toCsv } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";
import { refreshMoney, summariesQuery, workersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/app/workers/")({
  head: () => ({ meta: [{ title: "Workers | HisabBook" }] }),
  component: WorkersPage,
});

interface ImportRow {
  name: string;
  phone: string;
  daily_rate: number;
  joining_date: string;
  address: string;
  duplicate: boolean;
  valid: boolean;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === "," || ch === "\t") && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function ImportWorkersDialog({ existing }: { existing: { name: string; phone: string | null }[] }) {
  const { t } = usePrefs();
  const cid = useContractorId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<ImportRow[]>([]);

  function checkAndSet(text: string) {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setRows([]);
      return;
    }
    const existingKeys = new Set(
      existing.map((w) => `${w.name.trim().toLowerCase()}|${(w.phone ?? "").replace(/\D/g, "")}`),
    );
    const existingNames = new Set(existing.map((w) => w.name.trim().toLowerCase()));
    const seen = new Set<string>();
    const startIdx = /name/i.test(lines[0] ?? "") ? 1 : 0;
    const parsed: ImportRow[] = [];
    for (let i = startIdx; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i] ?? "");
      const name = (cols[0] ?? "").slice(0, 120);
      const phone = (cols[1] ?? "").slice(0, 30);
      const rateRaw = Number((cols[2] ?? "0").replace(/[₹,\s]/g, ""));
      const joining = /^\d{4}-\d{2}-\d{2}$/.test(cols[3] ?? "")
        ? (cols[3] ?? isoDate())
        : isoDate();
      const address = (cols[4] ?? "").slice(0, 300);
      const cleanPhone = phone.replace(/\D/g, "");
      const key = `${name.toLowerCase()}|${cleanPhone}`;
      const isDup =
        seen.has(key) ||
        existingKeys.has(key) ||
        (cleanPhone === "" && existingNames.has(name.toLowerCase()));
      seen.add(key);
      parsed.push({
        name,
        phone,
        daily_rate: Number.isFinite(rateRaw) && rateRaw >= 0 ? rateRaw : 0,
        joining_date: joining,
        address,
        duplicate: isDup,
        valid: name.length > 0 && Number.isFinite(rateRaw) && rateRaw >= 0,
      });
    }
    setRows(parsed);
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    void file.text().then(checkAndSet);
  }

  const readyRows = rows.filter((r) => r.valid && !r.duplicate);
  const dupCount = rows.filter((r) => r.duplicate).length;

  const commit = useMutation({
    mutationFn: async () => {
      if (readyRows.length === 0)
        throw new Error(t("No new valid rows to import.", "ইমপোর্ট করার মতো নতুন তথ্য নেই।"));
      const payload = readyRows.map((r) => ({
        contractor_id: cid,
        name: r.name,
        phone: r.phone || null,
        daily_rate: r.daily_rate,
        joining_date: r.joining_date,
        address: r.address || null,
        status: "active",
      }));
      const res = await supabase.from("workers").insert(payload);
      if (res.error) throw res.error;
      return payload.length;
    },
    onSuccess: (n) => {
      toast.success(t(`Imported ${n} workers.`, `${n} জন শ্রমিক ইমপোর্ট হয়েছে।`));
      void qc.invalidateQueries({ queryKey: ["workers"] });
      refreshMoney(qc);
      setRows([]);
      setOpen(false);
    },
    onError: (e) => toast.error(friendlyError(e, t)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="size-4" />
          {t("Import CSV", "CSV ইমপোর্ট")}
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("Import workers with duplicate check", "ডুপ্লিকেট যাচাইসহ শ্রমিক ইমপোর্ট")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "Upload a CSV/TSV exported from Excel (columns: Name, Phone, Daily Rate, Joining Date YYYY-MM-DD, Address). Duplicates are skipped automatically.",
              "এক্সেল থেকে CSV/TSV আপলোড করুন (কলাম: Name, Phone, Daily Rate, Joining Date, Address)। ডুপ্লিকেট স্বয়ংক্রিয়ভাবে বাদ দেওয়া হবে।",
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-3">
          <label className="glass-pill jelly-btn inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-medium">
            <FileSpreadsheet className="size-4 text-brand" />
            <span>{t("Choose CSV file", "CSV ফাইল বাছুন")}</span>
            <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={onFile} />
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              downloadText(
                "hisabbook-workers-template.csv",
                toCsv([
                  ["Name", "Phone", "Daily Rate", "Joining Date", "Address"],
                  ["Rahim Sheikh", "9876543210", 600, isoDate(), "Kolkata"],
                ]),
              )
            }
          >
            {t("Download template", "টেমপ্লেট ডাউনলোড")}
          </Button>
        </div>
        {rows.length > 0 ? (
          <div className="mt-2">
            <div className="mb-2 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 font-semibold text-success">
                <CheckCircle2 className="size-3.5" />
                {readyRows.length} {t("ready", "প্রস্তুত")}
              </span>
              {dupCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 font-semibold text-warning">
                  <AlertCircle className="size-3.5" />
                  {dupCount} {t("duplicate skipped", "ডুপ্লিকেট বাদ")}
                </span>
              ) : null}
            </div>
            <div className="max-h-60 overflow-auto rounded-2xl border border-border/70">
              <table className="tabular w-full text-xs">
                <thead className="sticky top-0 bg-accent/90 text-left">
                  <tr>
                    <th className="px-3 py-2">{t("Name", "নাম")}</th>
                    <th className="px-3 py-2">{t("Phone", "ফোন")}</th>
                    <th className="px-3 py-2 text-right">{t("Rate", "রেট")}</th>
                    <th className="px-3 py-2">{t("Status", "অবস্থা")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={`${r.name}-${i}`} className="border-t border-border/50">
                      <td className="px-3 py-1.5 font-medium">{r.name || "—"}</td>
                      <td className="px-3 py-1.5">{r.phone || "—"}</td>
                      <td className="px-3 py-1.5 text-right">{money(r.daily_rate)}</td>
                      <td className="px-3 py-1.5">
                        {r.duplicate ? (
                          <span className="text-warning">{t("Duplicate", "ডুপ্লিকেট")}</span>
                        ) : r.valid ? (
                          <span className="text-success">{t("New", "নতুন")}</span>
                        ) : (
                          <span className="text-destructive">{t("Invalid", "অবৈধ")}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <Button
            onClick={() => commit.mutate()}
            disabled={commit.isPending || readyRows.length === 0}
          >
            {commit.isPending
              ? t("Importing…", "ইমপোর্ট হচ্ছে…")
              : t(`Import ${readyRows.length} workers`, `${readyRows.length} জন ইমপোর্ট করুন`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WorkersPage() {
  const { t, lang } = usePrefs();
  const cid = useContractorId();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const workers = useQuery(workersQuery(cid));
  const summaries = useQuery(summariesQuery(null, null, null, cid));
  if (workers.isPending) return <Loading />;
  if (workers.isError) return <ErrorNote error={workers.error} />;
  const needle = q.trim().toLowerCase();
  const rows = workers.data.filter(
    (w) =>
      (status === "all" || w.status === status) &&
      (needle === "" ||
        w.name.toLowerCase().includes(needle) ||
        w.worker_code.toLowerCase().includes(needle) ||
        (w.phone ?? "").includes(needle)),
  );
  const dueOf = (id: string) => Number(summaries.data?.find((s) => s.worker_id === id)?.due ?? 0);
  return (
    <>
      <PageHeader
        title={t("Workers", "শ্রমিক")}
        subtitle={`${workers.data.length} ${t("in total", "জন মোট")}`}
        actions={
          <>
            <ImportWorkersDialog existing={workers.data} />
            <WorkerDialog
              trigger={
                <Button>
                  <Plus className="size-4" />
                  {t("Add worker", "শ্রমিক যোগ করুন")}
                </Button>
              }
            />
          </>
        }
      />
      {workers.data.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("No workers yet", "এখনও কোনো শ্রমিক নেই")}
          text={t(
            "Add a worker with their daily wage to start marking attendance.",
            "হাজিরা শুরু করতে দৈনিক মজুরিসহ শ্রমিক যোগ করুন।",
          )}
          action={
            <WorkerDialog
              trigger={
                <Button>
                  <Plus className="size-4" />
                  {t("Add worker", "শ্রমিক যোগ করুন")}
                </Button>
              }
            />
          }
        />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Search by name, ID or phone", "নাম, আইডি বা ফোন দিয়ে খুঁজুন")}
              aria-label={t("Search workers", "শ্রমিক খুঁজুন")}
            />
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label={t("Status", "অবস্থা")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All", "সব")}</SelectItem>
                <SelectItem value="active">{t("Active", "সক্রিয়")}</SelectItem>
                <SelectItem value="inactive">{t("Inactive", "নিষ্ক্রিয়")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="glass-surface overflow-x-auto rounded-3xl">
            <table className="tabular w-full min-w-[720px] text-sm">
              <thead className="sticky top-0 bg-accent/85 text-left text-xs uppercase tracking-wide text-accent-foreground backdrop-blur">
                <tr>
                  <th className="px-3 py-2.5 font-medium">{t("ID", "আইডি")}</th>
                  <th className="px-3 py-2.5 font-medium">{t("Name", "নাম")}</th>
                  <th className="px-3 py-2.5 font-medium">{t("Phone", "ফোন")}</th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    {t("Daily wage", "দৈনিক মজুরি")}
                  </th>
                  <th className="px-3 py-2.5 font-medium">{t("Joined", "যোগদান")}</th>
                  <th className="px-3 py-2.5 text-right font-medium">{t("Due", "বাকি")}</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => (
                  <tr
                    key={w.id}
                    className="border-t border-border/60 transition-colors hover:bg-accent/45"
                  >
                    <td className="allow-copy px-3 py-2.5 font-mono text-xs">{w.worker_code}</td>
                    <td className="px-3 py-2.5">
                      <Link
                        to="/app/workers/$workerId"
                        params={{ workerId: w.id }}
                        className="font-medium text-brand hover:underline"
                      >
                        {w.name}
                      </Link>
                      {w.status === "inactive" ? (
                        <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {t("Inactive", "নিষ্ক্রিয়")}
                        </span>
                      ) : null}
                    </td>
                    <td className="allow-copy px-3 py-2.5">{w.phone ?? "—"}</td>
                    <td className="px-3 py-2.5 text-right">{money(Number(w.daily_rate))}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {showDate(w.joining_date, lang)}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-semibold ${dueOf(w.id) > 0 ? "text-destructive" : ""}`}
                    >
                      {money(dueOf(w.id))}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <WorkerDialog
                        worker={w}
                        trigger={
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`${t("Edit", "সম্পাদনা")} ${w.name}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                {t("No worker matches your search.", "আপনার খোঁজের সাথে কোনো শ্রমিক মেলেনি।")}
              </p>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
