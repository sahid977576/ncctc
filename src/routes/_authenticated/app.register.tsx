import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Download, Plus, Printer, Table2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PaymentDialog } from "@/components/app/PaymentDialog";
import { EmptyState, ErrorNote, Loading, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useContractorId } from "@/hooks/use-session";
import { downloadText, money, num, toCsv } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import {
  projectsQuery,
  rowStatus,
  statusLabel,
  summariesQuery,
  type SummaryRow,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

interface Search {
  from?: string;
  to?: string;
  project?: string;
  q?: string;
}
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export const Route = createFileRoute("/_authenticated/app/register")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(isDate(s["from"]) ? { from: s["from"] } : {}),
    ...(isDate(s["to"]) ? { to: s["to"] } : {}),
    ...(typeof s["project"] === "string" && s["project"] !== "" ? { project: s["project"] } : {}),
    ...(typeof s["q"] === "string" && s["q"] !== "" ? { q: s["q"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Work Register | HisabBook" }] }),
  component: RegisterPage,
});

const ALL = "all";
type SortKey =
  "worker_code" | "worker_name" | "total_days" | "labour_amount" | "total_paid" | "due";
const PAGE = 25;

function RegisterPage() {
  const { t } = usePrefs();
  const cid = useContractorId();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({
    key: "worker_code",
    asc: true,
  });
  const [page, setPage] = useState(0);
  const projects = useQuery(projectsQuery(cid));
  const hasDateFilter = Boolean(search.from || search.to);
  const { data, isPending, isError, error } = useQuery(
    summariesQuery(search.from ?? null, search.to ?? null, search.project ?? null, cid),
  );

  function patch(p: Search) {
    setPage(0);
    void navigate({
      to: ".",
      search: (prev) => {
        const next: Search = { ...prev, ...p };
        for (const k of ["from", "to", "project", "q"] as const)
          if (next[k] === "" || next[k] === undefined) delete next[k];
        return next;
      },
      replace: true,
    });
  }

  if (isPending) return <Loading />;
  if (isError) return <ErrorNote error={error} />;

  const q = (search.q ?? "").toLowerCase();
  const rows = data
    .filter(
      (r) =>
        q === "" ||
        r.worker_name.toLowerCase().includes(q) ||
        r.worker_code.toLowerCase().includes(q),
    )
    .sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      const cmp =
        typeof x === "string" && typeof y === "string" ? x.localeCompare(y) : Number(x) - Number(y);
      return sort.asc ? cmp : -cmp;
    });
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const sum = (k: keyof SummaryRow) => rows.reduce((s, r) => s + Number(r[k]), 0);

  const dueHeader = hasDateFilter ? t("Period Balance", "সময়ের ব্যালেন্স") : t("Due", "বাকি");
  const headers = [
    t("ID", "আইডি"),
    t("Worker Name", "শ্রমিকের নাম"),
    t("Total Day Work", "মোট কাজের দিন"),
    t("Current Rate", "বর্তমান রেট"),
    t("Total Amount", "মোট টাকা"),
    t("Leni (Advance)", "লেনি (অগ্রিম)"),
    t("Gari Vara", "গাড়ি ভাড়া"),
    t("Barite Deya Hoyeche", "বাড়িতে দেওয়া হয়েছে"),
    t("At Home Next Payment", "বাড়িতে পরের পেমেন্ট"),
    t("At Home Final Payment", "বাড়িতে চূড়ান্ত পেমেন্ট"),
    t("Total Deya Hoyeche", "মোট দেওয়া হয়েছে"),
    dueHeader,
    t("Payment Status", "পেমেন্টের অবস্থা"),
  ];
  const cells = (r: SummaryRow): (string | number)[] => [
    r.worker_code,
    r.worker_name,
    Number(r.total_days),
    Number(r.daily_rate),
    Number(r.labour_amount) + Number(r.adjustments),
    Number(r.advance),
    Number(r.travel),
    Number(r.home_paid),
    Number(r.home_next),
    Number(r.home_final),
    Number(r.total_paid),
    Number(r.due),
    t(...statusLabel[rowStatus(r)]),
  ];

  async function exportExcel() {
    try {
      const { default: writeXlsxFile } = await import("write-excel-file");
      const sheet = [
        headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
        ...rows.map((r) =>
          cells(r).map((c) =>
            typeof c === "number" ? { value: c, type: Number } : { value: c, type: String },
          ),
        ),
      ];
      await writeXlsxFile(sheet, { fileName: "hisabbook-work-register.xlsx" });
    } catch {
      toast.error(t("The Excel file could not be created.", "এক্সেল ফাইল তৈরি করা যায়নি।"));
    }
  }

  const th = (label: string, key?: SortKey, right = true) => (
    <th
      className={cn(
        "whitespace-nowrap px-3 py-2.5 font-medium",
        right ? "text-right" : "text-left",
      )}
    >
      {key ? (
        <button
          type="button"
          className="inline-flex items-center gap-1 hover:text-foreground"
          onClick={() => setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }))}
        >
          {label}
          <ArrowUpDown className="size-3" />
        </button>
      ) : (
        label
      )}
    </th>
  );

  return (
    <>
      <PageHeader
        title={t("Work Register", "কাজের খাতা")}
        subtitle={
          hasDateFilter
            ? t(
                "Showing totals for the selected dates. Totals use each day's historical wage rate.",
                "নির্বাচিত তারিখের হিসাব দেখানো হচ্ছে। প্রতিটি দিনে সেই দিনের রেট ব্যবহৃত হয়েছে।",
              )
            : t(
                "Totals are calculated from attendance (using each day's rate) and payments.",
                "হাজিরা (প্রতিটি দিনের রেট) ও পেমেন্ট থেকে মোট হিসাব করা হয়।",
              )
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void exportExcel()}
              disabled={rows.length === 0}
            >
              <Download className="size-4" />
              Excel
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadText("hisabbook-work-register.csv", toCsv([headers, ...rows.map(cells)]))
              }
              disabled={rows.length === 0}
            >
              <Download className="size-4" />
              CSV
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" />
              {t("Print", "প্রিন্ট")}
            </Button>
          </>
        }
      />
      <Panel className="no-print mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1.5 text-sm font-medium">
            {t("Search", "খুঁজুন")}
            <Input
              value={search.q ?? ""}
              placeholder={t("Name or ID", "নাম বা আইডি")}
              onChange={(e) => patch({ q: e.target.value })}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("From", "থেকে")}
            <Input
              type="date"
              value={search.from ?? ""}
              onChange={(e) => patch({ from: e.target.value })}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("To", "পর্যন্ত")}
            <Input
              type="date"
              value={search.to ?? ""}
              onChange={(e) => patch({ to: e.target.value })}
            />
          </label>
          <div className="grid gap-1.5 text-sm font-medium">
            {t("Project", "প্রকল্প")}
            <Select
              value={search.project ?? ALL}
              onValueChange={(v) => patch({ project: v === ALL ? "" : v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("All projects", "সব প্রকল্প")}</SelectItem>
                {(projects.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Panel>
      {rows.length === 0 ? (
        <EmptyState
          icon={Table2}
          title={t("Nothing to show", "দেখানোর মতো কিছু নেই")}
          text={t(
            "Add workers and mark attendance to fill the register.",
            "খাতা পূরণ করতে শ্রমিক যোগ করুন ও হাজিরা দিন।",
          )}
        />
      ) : (
        <div className="glass-surface overflow-x-auto rounded-3xl">
          <table className="tabular w-full min-w-[1100px] text-sm">
            <thead className="sticky top-0 bg-accent/85 text-xs uppercase tracking-wide text-accent-foreground backdrop-blur">
              <tr>
                {th(headers[0] ?? "", "worker_code", false)}
                {th(headers[1] ?? "", "worker_name", false)}
                {th(headers[2] ?? "", "total_days")}
                {th(headers[3] ?? "")}
                {th(headers[4] ?? "", "labour_amount")}
                {th(headers[5] ?? "")}
                {th(headers[6] ?? "")}
                {th(headers[7] ?? "")}
                {th(headers[8] ?? "")}
                {th(headers[9] ?? "")}
                {th(headers[10] ?? "", "total_paid")}
                {th(headers[11] ?? "", "due")}
                {th(headers[12] ?? "", undefined, false)}
                <th className="no-print px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const st = rowStatus(r);
                return (
                  <tr
                    key={r.worker_id}
                    className="border-t border-border/60 transition-colors hover:bg-accent/45"
                  >
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">
                      {r.worker_code}
                    </td>
                    <td className="px-3 py-2.5 font-medium">{r.worker_name}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.total_days))}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.daily_rate))}</td>
                    <td className="px-3 py-2.5 text-right font-medium">
                      {num(Number(r.labour_amount) + Number(r.adjustments))}
                    </td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.advance))}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.travel))}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.home_paid))}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.home_next))}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.home_final))}</td>
                    <td className="px-3 py-2.5 text-right">{num(Number(r.total_paid))}</td>
                    <td
                      className={cn(
                        "px-3 py-2.5 text-right font-semibold",
                        Number(r.due) > 0 ? "text-destructive" : "text-success",
                      )}
                    >
                      {num(Number(r.due))}
                    </td>
                    <td className="px-3 py-2.5">{t(...statusLabel[st])}</td>
                    <td className="no-print px-3 py-1.5 text-right">
                      <PaymentDialog
                        workerId={r.worker_id}
                        trigger={
                          <Button size="sm" variant="outline">
                            <Plus className="size-3.5" />
                            {t("Pay", "দিন")}
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t-2 border-border/80 bg-accent/55 font-semibold">
              <tr>
                <td className="px-3 py-2.5" colSpan={2}>
                  {t("Total", "মোট")} ({rows.length})
                </td>
                <td className="px-3 py-2.5 text-right">{num(sum("total_days"))}</td>
                <td />
                <td className="px-3 py-2.5 text-right">
                  {num(sum("labour_amount") + sum("adjustments"))}
                </td>
                <td className="px-3 py-2.5 text-right">{num(sum("advance"))}</td>
                <td className="px-3 py-2.5 text-right">{num(sum("travel"))}</td>
                <td className="px-3 py-2.5 text-right">{num(sum("home_paid"))}</td>
                <td className="px-3 py-2.5 text-right">{num(sum("home_next"))}</td>
                <td className="px-3 py-2.5 text-right">{num(sum("home_final"))}</td>
                <td className="px-3 py-2.5 text-right">{num(sum("total_paid"))}</td>
                <td className="px-3 py-2.5 text-right">{money(sum("due"))}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {pages > 1 ? (
        <div className="no-print mt-4 flex items-center justify-end gap-2 text-sm">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            {t("Previous", "আগের")}
          </Button>
          <span className="tabular text-muted-foreground">
            {page + 1} / {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("Next", "পরের")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
