import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchQuotations,
  fetchAdminProfile,
  getStoredAdminProfile,
  hasAdminPermission,
  updateQuotationStatus,
  clearAdminToken,
} from "../api/admin";
import AdminChatPanel from "../components/admin/AdminChatPanel";
import QuotationActionsModal from "../components/admin/QuotationActionsModal";
import CreateQuotationModal from "../components/admin/CreateQuotationModal";
import QuotationReportsView from "../components/admin/QuotationReportsView";
import SubUsersView from "../components/admin/SubUsersView";
import CustomSelect from "../components/plans/quotation/CustomSelect";

const STATUS_STYLES = {
  pending: "bg-[#FDECC8] text-[#8A6D1E]",
  contacted: "bg-[#DCEBFB] text-[#1D5A96]",
  converted: "bg-[#DDF3E4] text-[#1E7A46]",
  closed: "bg-[#EDEDED] text-[#5b5b5b]",
};

const STATUS_OPTIONS = ["pending", "contacted", "converted", "closed"];

function getQuotationLoadError(err) {
  if (!err.response) {
    return "Cannot reach the backend API. Check that the backend is deployed and VITE_API_URL points to its /api URL.";
  }
  if (err.response.status >= 500) {
    return "The backend or its database is unavailable. Check the backend deployment logs and MongoDB connection.";
  }
  return err.response.data?.message || "Could not load quotations.";
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [adminProfile, setAdminProfile] = useState(() => getStoredAdminProfile());
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [chatQuotation, setChatQuotation] = useState(null);
  const [actionsQuotation, setActionsQuotation] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("quotations");

  const canViewQuotations = hasAdminPermission(adminProfile, "view_quotations");
  const canCreateQuotations = hasAdminPermission(adminProfile, "create_quotations");
  const canSendQuotations = hasAdminPermission(adminProfile, "send_quotations");
  const canViewReports = hasAdminPermission(adminProfile, "view_reports");
  const canManageContent = hasAdminPermission(adminProfile, "manage_content");
  const isSuperAdmin = Boolean(adminProfile?.isSuperAdmin);

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const profile = await fetchAdminProfile();
      setAdminProfile(profile);

      if (hasAdminPermission(profile, "view_quotations")) {
        const data = await fetchQuotations();
        setQuotations(data);
      } else {
        setQuotations([]);
        if (hasAdminPermission(profile, "view_reports")) {
          setActiveTab("reports");
        } else if (hasAdminPermission(profile, "manage_content")) {
          navigate("/admin/content");
          return;
        }
      }
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/admin/login");
        return;
      }
      setError(getQuotationLoadError(err));
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadQuotations();
  }, [loadQuotations]);

  async function handleStatusChange(id, status) {
    setUpdatingId(id);
    try {
      const updated = await updateQuotationStatus(id, status);
      setQuotations((prev) =>
        prev.map((q) => (q._id === id ? updated : q))
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function handleLogout() {
    clearAdminToken();
    navigate("/admin/login");
  }

  const visibleQuotations =
    statusFilter === "all"
      ? quotations
      : quotations.filter((q) => q.status === statusFilter);

  return (
    <section className="min-h-screen bg-[#FDF6E8] px-6 py-10 md:px-12">
      <div className="mx-auto max-w-[1100px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] font-extrabold text-[#202020]">
                Quote Requests
              </h1>
              {adminProfile && (
                <span className="rounded-full bg-[#FCEBC5] px-3 py-0.5 text-[11px] font-bold text-[#202020]">
                  {isSuperAdmin ? "Primary Admin" : `${adminProfile.name} (Sub-User)`}
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px] text-[#5b5140]">
              {quotations.length} total request
              {quotations.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canCreateQuotations && (
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex h-[42px] items-center rounded-xl bg-[#F5C15C] px-5 text-[13px] font-semibold text-[#202020] hover:bg-[#eab145]"
              >
                + New Quotation
              </button>
            )}
            {canManageContent && (
              <Link to="/admin/content" className="inline-flex h-[42px] items-center rounded-xl bg-[#202020] px-5 text-[13px] font-semibold text-[#F5C15C] hover:bg-black">
                Blog &amp; Shop Pricing
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="h-[42px] rounded-xl border border-[#202020] px-5 text-[13px] font-semibold text-[#202020] hover:bg-black/5"
            >
              Log Out
            </button>
          </div>
        </div>

        {/* Main View Switcher: Quotations | Reports & Analytics | Sub-Users */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#E7CF99] pb-3">
          {canViewQuotations && (
            <button
              type="button"
              onClick={() => setActiveTab("quotations")}
              className={`rounded-xl px-4 py-2 text-[13px] font-bold transition ${
                activeTab === "quotations"
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "bg-white text-[#5b5140] hover:bg-black/5"
              }`}
            >
              Quotations ({quotations.length})
            </button>
          )}
          {canViewReports && (
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={`rounded-xl px-4 py-2 text-[13px] font-bold transition ${
                activeTab === "reports"
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "bg-white text-[#5b5140] hover:bg-black/5"
              }`}
            >
              Reports &amp; Analytics
            </button>
          )}
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab("sub-users")}
              className={`rounded-xl px-4 py-2 text-[13px] font-bold transition ${
                activeTab === "sub-users"
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "bg-white text-[#5b5140] hover:bg-black/5"
              }`}
            >
              Sub-Users Access
            </button>
          )}
        </div>

        {activeTab === "sub-users" && isSuperAdmin ? (
          <SubUsersView />
        ) : activeTab === "reports" && canViewReports ? (
          <QuotationReportsView />
        ) : !canViewQuotations ? (
          <div className="mt-8 rounded-2xl border border-[#E7CF99] bg-white p-8 text-center text-[13px] text-[#5b5140]">
            You do not have permission to view quotations. Use the tabs above to access your allowed sections.
          </div>
        ) : (
          <>
        {/* Status filter tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {["all", ...STATUS_OPTIONS].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-4 py-1.5 text-[12px] font-semibold capitalize transition ${
                statusFilter === s
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "bg-white text-[#5b5140] hover:bg-black/5"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-[#FBE7E5] px-4 py-3 text-[13px] font-medium text-[#C0392B]">
            {error}
          </p>
        )}

        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#E7CF99] bg-white">
          {loading ? (
            <p className="p-8 text-center text-[14px] text-[#5b5140]">
              Loading...
            </p>
          ) : visibleQuotations.length === 0 ? (
            <p className="p-8 text-center text-[14px] text-[#5b5140]">
              No quote requests here yet.
            </p>
          ) : (
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#F0E6CF] bg-[#FDF6E8] text-[11px] uppercase tracking-[1px] text-[#8a7c5c]">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Service / Plan</th>
                  <th className="px-5 py-3">Grand Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {visibleQuotations.map((q) => (
                  <tr
                    key={q._id}
                    className="border-b border-[#F5EEDB] last:border-0"
                  >
                    <td className="px-5 py-4 align-top text-[#5b5140]">
                      {new Date(q.createdAt).toLocaleDateString()}
                      <div className="text-[11px] text-[#a89a7c]">
                        {new Date(q.createdAt).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="font-semibold text-[#202020]">
                        {q.user?.name || q.customerName || "Guest"}
                      </div>
                      <div className="text-[12px] text-[#5b5140]">
                        {q.user?.email || q.customerEmail || "-"}
                      </div>
                      <div className="text-[12px] text-[#5b5140]">
                        {q.user?.phone || q.customerPhone || "-"}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="font-medium text-[#202020]">
                        {q.serviceSlug}
                      </div>
                      <div className="text-[12px] text-[#5b5140]">
                        {q.planName || q.planSlug}
                      </div>
                      <div className="text-[11px] uppercase text-[#a89a7c]">
                        {q.quotationType}
                      </div>
                      {q.createdBy?.actorName && (
                        <div className="mt-1 inline-block rounded-full bg-[#FCEBC5] px-2 py-0.5 text-[10.5px] font-semibold text-[#202020]">
                          By: {q.createdBy.actorName}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 align-top font-semibold text-[#202020]">
                      {q.grandTotal ? `₹${q.grandTotal.toLocaleString()}` : "-"}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <CustomSelect
                        ariaLabel="Quotation status"
                        value={q.status}
                        disabled={updatingId === q._id || !canSendQuotations}
                        onChange={(val) => handleStatusChange(q._id, val)}
                        options={STATUS_OPTIONS.map((s) => ({
                          value: s,
                          label: s.charAt(0).toUpperCase() + s.slice(1),
                        }))}
                        buttonClassName={`inline-flex items-center gap-1.5 rounded-full border-0 px-3 py-1.5 text-[12px] font-semibold capitalize outline-none disabled:opacity-60 ${
                          STATUS_STYLES[q.status] || STATUS_STYLES.pending
                        }`}
                        menuClassName="min-w-[140px]"
                      />
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => setChatQuotation(q)}
                          className="rounded-lg border border-[#E7CF99] px-3 py-1.5 text-[12px] font-semibold text-[#202020] hover:bg-black/5"
                        >
                          Message
                        </button>
                        {canSendQuotations && (
                          <button
                            onClick={() => setActionsQuotation(q)}
                            className="rounded-lg bg-[#202020] px-3 py-1.5 text-[12px] font-semibold text-[#F5C15C] hover:bg-black"
                          >
                            Quotation
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
          </>
        )}
      </div>

      {chatQuotation && (
        <AdminChatPanel
          quotation={chatQuotation}
          onClose={() => setChatQuotation(null)}
        />
      )}

      {actionsQuotation && (
        <QuotationActionsModal
          quotation={actionsQuotation}
          onClose={() => setActionsQuotation(null)}
          onSent={(updated) => {
            setActionsQuotation(updated);
            setQuotations((prev) =>
              prev.map((q) => (q._id === updated._id ? updated : q))
            );
          }}
        />
      )}

      {createOpen && (
        <CreateQuotationModal
          onClose={() => setCreateOpen(null)}
          onCreated={(created) => {
            setQuotations((prev) => [
              created,
              ...prev.filter((q) => q._id !== created._id),
            ]);
          }}
        />
      )}
    </section>
  );
}
