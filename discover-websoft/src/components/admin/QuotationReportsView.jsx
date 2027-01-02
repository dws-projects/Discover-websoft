import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchQuotationReports } from "../../api/admin";
import useManagedServices from "../../hooks/useManagedServices";

const RANGE_OPTIONS = [
  { value: "7", label: "Last 7 Days" },
  { value: "30", label: "Last 30 Days" },
  { value: "90", label: "Last 90 Days" },
  { value: "all", label: "All Time" },
];

function KpiCard({ label, value, subtext, accent = "border-[#E7CF99] bg-white" }) {
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${accent}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6e6146]">
        {label}
      </p>
      <p className="mt-1.5 text-[26px] font-extrabold leading-none text-[#202020]">
        {value}
      </p>
      {subtext && (
        <p className="mt-2 text-[11.5px] font-medium text-[#5b5140]">{subtext}</p>
      )}
    </div>
  );
}

function DonutChart({ segments }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-[140px] w-[140px] shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#F3E6C8"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg) => {
              const dash = (seg.value / total) * circumference;
              const currentOffset = offset;
              offset += dash;
              if (seg.value === 0) return null;
              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[20px] font-extrabold text-[#202020]">{total}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6e6146]">
            Actions
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="space-y-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-2 font-semibold text-[#202020]">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.label}
                </span>
                <span className="font-bold text-[#202020]">
                  {seg.value}{" "}
                  <span className="text-[11px] font-medium text-[#6e6146]">
                    ({pct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3E6C8]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: seg.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function QuotationReportsView() {
  const services = useManagedServices();
  const [days, setDays] = useState("30");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actorFilter, setActorFilter] = useState("all");

  const serviceTitleMap = useMemo(() => {
    const map = new Map();
    for (const s of services) {
      map.set(s.slug, s.title);
    }
    return map;
  }, [services]);

  const loadReport = useCallback(async (selectedDays) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchQuotationReports(selectedDays);
      setReport(data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load quotation reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport(days);
  }, [days, loadReport]);

  if (loading && !report) {
    return (
      <div className="mt-8 rounded-2xl border border-[#E7CF99] bg-white p-10 text-center text-[13px] text-[#5b5140]">
        Loading quotation analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 rounded-2xl border border-[#F2C6C6] bg-[#FDECEC] p-6 text-[13px] text-[#C0392B]">
        {error}
      </div>
    );
  }

  const summary = report?.summary || {};
  const statusBreakdown = report?.statusBreakdown || {};
  const topServices = report?.topServices || [];
  const dailyTrend = report?.dailyTrend || [];
  const actorActivity = report?.actorActivity || [];
  const recentActivity = report?.recentActivity || [];
  const filteredActivity =
    actorFilter === "all"
      ? recentActivity
      : recentActivity.filter(
          (item) => (item.actorEmail || item.actorName) === actorFilter
        );

  const maxServiceCount = Math.max(
    1,
    ...topServices.map((item) => item.count || 0)
  );
  const maxTrendValue = Math.max(
    1,
    ...dailyTrend.map((d) => Math.max(d.total || 0, d.emailed || 0, d.downloaded || 0))
  );

  const deliverySegments = [
    {
      label: "Admin Emailed",
      value: summary.adminEmailsSent || 0,
      color: "#202020",
    },
    {
      label: "Admin PDF Downloaded",
      value: summary.adminPdfDownloads || 0,
      color: "#F5A623",
    },
    {
      label: "User Auto-Emailed",
      value: summary.autoEmailsSent || 0,
      color: "#1E7A46",
    },
    {
      label: "User Self-Downloaded PDF",
      value: summary.userPdfDownloads || 0,
      color: "#2563EB",
    },
  ];

  const statusItems = [
    { label: "Pending", key: "pending", color: "#F5A623" },
    { label: "Contacted", key: "contacted", color: "#2563EB" },
    { label: "Converted", key: "converted", color: "#1E7A46" },
    { label: "Closed", key: "closed", color: "#6B7280" },
  ];

  const totalQuotes = Math.max(1, summary.totalQuotations || 0);

  return (
    <div className="mt-6 space-y-6">
      {/* Range filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDays(opt.value)}
              className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                days === opt.value
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "bg-white text-[#5b5140] hover:bg-black/5"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => loadReport(days)}
          disabled={loading}
          className="rounded-xl border border-[#E7CF99] bg-white px-4 py-1.5 text-[12px] font-semibold text-[#202020] hover:bg-[#FFF8E8] disabled:opacity-60"
        >
          {loading ? "Refreshing..." : "Refresh Report"}
        </button>
      </div>

      {/* KPI Numbers Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Total Quotations"
          value={summary.totalQuotations ?? 0}
          subtext={`Admin: ${summary.adminCreatedCount ?? 0} · User: ${summary.userSubmittedCount ?? 0}`}
          accent="border-[#E6C980] bg-[#FCEBC5]"
        />
        <KpiCard
          label="Admin Emailed"
          value={summary.adminEmailsSent ?? 0}
          subtext="Sent manually by admin"
        />
        <KpiCard
          label="Admin PDF Downloads"
          value={summary.adminPdfDownloads ?? 0}
          subtext="Downloaded to share"
        />
        <KpiCard
          label="User Self-Downloads"
          value={summary.userPdfDownloads ?? 0}
          subtext="Downloaded by customers"
        />
        <KpiCard
          label="User Auto-Emailed"
          value={summary.autoEmailsSent ?? 0}
          subtext="Instant site quote emails"
        />
        <KpiCard
          label="Quoted Value"
          value={`₹${Math.round(summary.totalQuotedValue || 0).toLocaleString("en-IN")}`}
          subtext={`Converted: ₹${Math.round(summary.convertedValue || 0).toLocaleString("en-IN")}`}
        />
      </div>

      {/* Graphs Row 1: Delivery Breakdown + Status & Type */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm">
          <h3 className="text-[15px] font-bold text-[#202020]">
            Delivery &amp; Download Breakdown
          </h3>
          <p className="mt-0.5 text-[12px] text-[#6e6146]">
            Admin emails, admin PDF downloads, user self-downloads &amp; auto-emails
          </p>
          <div className="mt-5">
            <DonutChart segments={deliverySegments} />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm">
          <h3 className="text-[15px] font-bold text-[#202020]">
            Quotation Type &amp; Status
          </h3>
          <p className="mt-0.5 text-[12px] text-[#6e6146]">
            Quick Quote ({summary.quickQuotesCount ?? 0}) vs Customised ({summary.customQuotesCount ?? 0})
          </p>

          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#F3E6C8]">
            <div
              className="h-full bg-[#F5A623]"
              style={{
                width: `${Math.round(((summary.quickQuotesCount || 0) / totalQuotes) * 100)}%`,
              }}
              title={`Quick Quotes: ${summary.quickQuotesCount || 0}`}
            />
            <div
              className="h-full bg-[#202020]"
              style={{
                width: `${Math.round(((summary.customQuotesCount || 0) / totalQuotes) * 100)}%`,
              }}
              title={`Customised Quotations: ${summary.customQuotesCount || 0}`}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold text-[#5b5140]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F5A623]" />
              Quick Quote: {summary.quickQuotesCount ?? 0}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#202020]" />
              Customised: {summary.customQuotesCount ?? 0}
            </span>
          </div>

          <div className="mt-5 space-y-2.5">
            {statusItems.map((st) => {
              const count = statusBreakdown[st.key] || 0;
              const pct = Math.round((count / totalQuotes) * 100);
              return (
                <div key={st.key} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#202020]">{st.label}</span>
                    <span className="font-bold text-[#202020]">
                      {count}{" "}
                      <span className="text-[11px] font-medium text-[#6e6146]">
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3E6C8]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: st.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Services Chart (Numbers + Horizontal Bars) */}
      <div className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#202020]">
              Most Quoted Services
            </h3>
            <p className="mt-0.5 text-[12px] text-[#6e6146]">
              Kaunsi service ke sabse zyada quotations gaye hain (with email &amp; PDF breakdown)
            </p>
          </div>
          {topServices[0] && (
            <span className="rounded-full bg-[#FCEBC5] px-3 py-1 text-[11px] font-bold text-[#202020]">
              Top: {serviceTitleMap.get(topServices[0].serviceSlug) || topServices[0].serviceSlug} ({topServices[0].count})
            </span>
          )}
        </div>

        {topServices.length === 0 ? (
          <p className="mt-6 text-center text-[13px] text-[#6e6146]">
            No service data in this date range.
          </p>
        ) : (
          <div className="mt-5 space-y-3.5">
            {topServices.map((svc, idx) => {
              const title =
                serviceTitleMap.get(svc.serviceSlug) || svc.serviceSlug;
              const widthPct = Math.max(
                4,
                Math.round((svc.count / maxServiceCount) * 100)
              );
              return (
                <div
                  key={svc.serviceSlug}
                  className="rounded-xl border border-[#F3E6C8] bg-[#FFFDF8] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-bold text-[#202020]">
                      #{idx + 1} {title}
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-[#5b5140]">
                      <span>Quotes: <strong className="text-[#202020]">{svc.count}</strong></span>
                      <span>Admin Mail: <strong className="text-[#202020]">{svc.adminEmailsSent}</strong></span>
                      <span>Admin PDF: <strong className="text-[#202020]">{svc.adminPdfDownloads}</strong></span>
                      <span>User PDF: <strong className="text-[#202020]">{svc.userPdfDownloads}</strong></span>
                      <span>Value: <strong className="text-[#202020]">₹{Math.round(svc.totalValue).toLocaleString("en-IN")}</strong></span>
                    </div>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F3E6C8]">
                    <div
                      className="h-full rounded-full bg-[#F5A623] transition-all duration-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Daily Trend Bar Chart */}
      <div className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#202020]">
              Daily Activity Trend (Last 14 Active Days)
            </h3>
            <p className="mt-0.5 text-[12px] text-[#6e6146]">
              Total quotations, emails sent &amp; PDF downloads per day
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold text-[#5b5140]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#202020]" />
              Quotes
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#F5A623]" />
              Emailed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />
              PDF Downloaded
            </span>
          </div>
        </div>

        {dailyTrend.length === 0 ? (
          <p className="mt-6 text-center text-[13px] text-[#6e6146]">
            No daily activity in this date range.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <div className="flex min-w-[520px] items-end gap-3 border-b border-[#E7CF99] pb-3 pt-4">
              {dailyTrend.map((day) => {
                const totalH = Math.max(6, Math.round((day.total / maxTrendValue) * 120));
                const emailH = day.emailed > 0 ? Math.max(6, Math.round((day.emailed / maxTrendValue) * 120)) : 0;
                const dlH = day.downloaded > 0 ? Math.max(6, Math.round((day.downloaded / maxTrendValue) * 120)) : 0;
                return (
                  <div
                    key={day.date}
                    className="flex flex-1 flex-col items-center gap-1.5"
                  >
                    <div className="flex h-[130px] items-end gap-1">
                      <div
                        title={`Quotes: ${day.total}`}
                        className="w-3 rounded-t bg-[#202020]"
                        style={{ height: `${totalH}px` }}
                      />
                      <div
                        title={`Emailed: ${day.emailed}`}
                        className="w-3 rounded-t bg-[#F5A623]"
                        style={{ height: `${emailH}px` }}
                      />
                      <div
                        title={`PDF Downloaded: ${day.downloaded}`}
                        className="w-3 rounded-t bg-[#2563EB]"
                        style={{ height: `${dlH}px` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[#202020]">
                      {day.total}/{day.emailed}/{day.downloaded}
                    </span>
                    <span className="text-[10px] text-[#6e6146]">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Sub-User & Team Activity (Who sent how many & to whom) */}
      <div className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#202020]">
              Sub-User &amp; Admin Activity (Who Sent What &amp; To Whom)
            </h3>
            <p className="mt-0.5 text-[12px] text-[#6e6146]">
              Har sub-user ne kitne quotations banaye, email kiye, PDF download kiye aur kis customer ko bheje
            </p>
          </div>

          {actorActivity.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActorFilter("all")}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  actorFilter === "all"
                    ? "bg-[#202020] text-[#F5C15C]"
                    : "bg-[#FDF6E8] text-[#5b5140] hover:bg-[#FCEBC5]"
                }`}
              >
                All Users
              </button>
              {actorActivity.map((act) => {
                const key = act.actorEmail || act.actorName;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActorFilter(key)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      actorFilter === key
                        ? "bg-[#202020] text-[#F5C15C]"
                        : "bg-[#FDF6E8] text-[#5b5140] hover:bg-[#FCEBC5]"
                    }`}
                  >
                    {act.actorName}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {actorActivity.length === 0 ? (
          <p className="mt-5 text-center text-[13px] text-[#6e6146]">
            No sub-user or admin quotation actions recorded in this period yet.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {actorActivity.map((act) => (
                <div
                  key={act.actorEmail || act.actorName}
                  className="rounded-xl border border-[#E7CF99] bg-[#FFFDF8] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-[#202020]">
                      {act.actorName}
                    </span>
                    <span className="rounded-full bg-[#FCEBC5] px-2.5 py-0.5 text-[10px] font-bold text-[#202020]">
                      {act.actorRole === "super_admin" ? "Primary Admin" : "Sub-User"}
                    </span>
                  </div>
                  {act.actorEmail && (
                    <p className="mt-0.5 text-[11.5px] text-[#6e6146]">
                      {act.actorEmail}
                    </p>
                  )}
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#F3E6C8] pt-2.5 text-center">
                    <div>
                      <p className="text-[15px] font-extrabold text-[#202020]">
                        {act.createdCount}
                      </p>
                      <p className="text-[10px] font-semibold text-[#6e6146]">
                        Created
                      </p>
                    </div>
                    <div>
                      <p className="text-[15px] font-extrabold text-[#1E7A46]">
                        {act.emailedCount}
                      </p>
                      <p className="text-[10px] font-semibold text-[#6e6146]">
                        Emailed
                      </p>
                    </div>
                    <div>
                      <p className="text-[15px] font-extrabold text-[#2563EB]">
                        {act.pdfDownloadedCount}
                      </p>
                      <p className="text-[10px] font-semibold text-[#6e6146]">
                        PDFs
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Detailed "Sent To" Log */}
            <div className="mt-5 overflow-x-auto rounded-xl border border-[#E7CF99]">
              <table className="w-full text-left text-[12.5px]">
                <thead className="border-b border-[#E7CF99] bg-[#FCEBC5] text-[10.5px] font-bold uppercase tracking-wider text-[#5b5140]">
                  <tr>
                    <th className="px-4 py-2.5">User / Staff</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Sent To (Customer)</th>
                    <th className="px-4 py-2.5">Service &amp; Plan</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-4 py-2.5">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3E6C8]">
                  {filteredActivity.map((log, i) => {
                    const actionBadge =
                      log.action === "emailed"
                        ? "bg-[#DDF3E4] text-[#1E7A46]"
                        : log.action === "pdf_downloaded"
                        ? "bg-[#DCEBFB] text-[#1D5A96]"
                        : log.action === "created"
                        ? "bg-[#FCEBC5] text-[#8A6D1E]"
                        : "bg-[#EDEDED] text-[#5b5b5b]";
                    const actionLabel =
                      log.action === "emailed"
                        ? "Emailed"
                        : log.action === "pdf_downloaded"
                        ? "PDF Downloaded"
                        : log.action === "created"
                        ? "Created"
                        : `Status: ${log.note || ""}`;
                    const svcTitle =
                      serviceTitleMap.get(log.serviceSlug) || log.serviceSlug;

                    return (
                      <tr key={`${log.quotationId}-${log.action}-${i}`} className="hover:bg-[#FFFDF8]">
                        <td className="px-4 py-2.5 align-top">
                          <p className="font-bold text-[#202020]">{log.actorName}</p>
                          {log.actorEmail && (
                            <p className="text-[11px] text-[#6e6146]">{log.actorEmail}</p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 align-top">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${actionBadge}`}>
                            {actionLabel}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 align-top">
                          <p className="font-semibold text-[#202020]">{log.recipientName}</p>
                          <p className="text-[11px] text-[#6e6146]">
                            {log.recipientEmail}
                            {log.recipientPhone ? ` · ${log.recipientPhone}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 align-top">
                          <p className="font-semibold text-[#202020]">{svcTitle}</p>
                          <p className="text-[11px] text-[#6e6146]">{log.planName}</p>
                        </td>
                        <td className="px-4 py-2.5 align-top font-bold text-[#202020]">
                          {log.amount ? `₹${Math.round(log.amount).toLocaleString("en-IN")}` : "-"}
                        </td>
                        <td className="px-4 py-2.5 align-top text-[11px] text-[#6e6146]">
                          {new Date(log.at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
