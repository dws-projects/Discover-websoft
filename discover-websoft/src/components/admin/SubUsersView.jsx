import { useCallback, useEffect, useState } from "react";
import {
  createSubUser,
  deleteSubUser,
  fetchSubUsers,
  updateSubUser,
} from "../../api/admin";
import { isValidEmail } from "../../utils/validation";

const PERMISSION_OPTIONS = [
  {
    key: "view_quotations",
    label: "View Quotations",
    desc: "View customer quote requests list",
  },
  {
    key: "create_quotations",
    label: "Create Quotations",
    desc: "Use + New Quotation builder",
  },
  {
    key: "send_quotations",
    label: "Send Email & Download PDF",
    desc: "Send/resend quotation emails, download PDFs, update status",
  },
  {
    key: "view_reports",
    label: "View Reports",
    desc: "Access Reports & Analytics charts and numbers",
  },
  {
    key: "manage_content",
    label: "Blog & Shop Pricing",
    desc: "Edit services, plans, blog posts, and T&C PDFs",
  },
];

export default function SubUsersView() {
  const [subUsers, setSubUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState(["view_quotations"]);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadSubUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchSubUsers();
      setSubUsers(list || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load sub-users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubUsers();
  }, [loadSubUsers]);

  function toggleNewPermission(key) {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Please enter the sub-user's name.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (permissions.length === 0) {
      setError("Select at least one permission.");
      return;
    }

    setCreating(true);
    try {
      const created = await createSubUser({
        name: name.trim(),
        email: email.trim(),
        password,
        permissions,
      });
      setSubUsers((prev) => [created, ...prev]);
      setName("");
      setEmail("");
      setPassword("");
      setPermissions(["view_quotations"]);
      setSuccess(`Sub-user "${created.name}" created. They can log in at /admin/login using Sub-User Login.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create sub-user.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleUserPermission(user, permKey) {
    const current = user.permissions || [];
    const next = current.includes(permKey)
      ? current.filter((p) => p !== permKey)
      : [...current, permKey];

    if (next.length === 0) {
      setError("A sub-user must have at least one permission.");
      return;
    }

    setError("");
    setBusyId(user._id);
    try {
      const updated = await updateSubUser(user._id, { permissions: next });
      setSubUsers((prev) =>
        prev.map((u) => (u._id === user._id ? updated : u))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not update permissions.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(user) {
    setError("");
    setBusyId(user._id);
    try {
      const updated = await updateSubUser(user._id, {
        isActive: !user.isActive,
      });
      setSubUsers((prev) =>
        prev.map((u) => (u._id === user._id ? updated : u))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not update status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user) {
    setError("");
    setBusyId(user._id);
    try {
      await deleteSubUser(user._id);
      setSubUsers((prev) => prev.filter((u) => u._id !== user._id));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete sub-user.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Create Sub-User Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm"
      >
        <h2 className="text-[16px] font-bold text-[#202020]">
          Add Sub-User with Custom Permissions
        </h2>
        <p className="mt-0.5 text-[12px] text-[#5b5140]">
          Sub-users log in via <strong>/admin/login → Sub-User Login</strong> and only see the sections you allow.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#202020]">
              Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sales Executive"
              className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-[#FFFDF8] px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#202020]">
              Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@discoverwebsoft.com"
              className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-[#FFFDF8] px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#202020]">
              Password * (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create password"
              className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-[#FFFDF8] px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
            />
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[12px] font-semibold text-[#202020]">
            Allowed Permissions
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {PERMISSION_OPTIONS.map((perm) => {
              const checked = permissions.includes(perm.key);
              return (
                <label
                  key={perm.key}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                    checked
                      ? "border-[#202020] bg-[#FCEBC5]"
                      : "border-[#E7CF99] bg-[#FFFDF8] hover:bg-[#FFF8E8]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleNewPermission(perm.key)}
                    className="mt-0.5 accent-[#202020]"
                  />
                  <div>
                    <p className="text-[12.5px] font-bold text-[#202020]">
                      {perm.label}
                    </p>
                    <p className="text-[11px] text-[#5b5140]">{perm.desc}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="mt-3 text-[12.5px] font-medium text-[#C0392B]">{error}</p>
        )}
        {success && (
          <p className="mt-3 text-[12.5px] font-medium text-[#1E7A46]">{success}</p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-[#202020] px-5 py-2.5 text-[13px] font-semibold text-[#F5C15C] hover:bg-black disabled:opacity-60"
          >
            {creating ? "Creating..." : "Create Sub-User"}
          </button>
        </div>
      </form>

      {/* Existing Sub-Users List */}
      <div className="rounded-2xl border border-[#E7CF99] bg-white p-5 shadow-sm">
        <h3 className="text-[15px] font-bold text-[#202020]">
          Existing Sub-Users ({subUsers.length})
        </h3>

        {loading ? (
          <p className="mt-4 text-[13px] text-[#5b5140]">Loading sub-users...</p>
        ) : subUsers.length === 0 ? (
          <p className="mt-4 text-[13px] text-[#5b5140]">
            No sub-users created yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {subUsers.map((u) => (
              <div
                key={u._id}
                className="rounded-xl border border-[#E7CF99] bg-[#FFFDF8] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-bold text-[#202020]">
                        {u.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          u.isActive
                            ? "bg-[#DDF3E4] text-[#1E7A46]"
                            : "bg-[#EDEDED] text-[#5b5b5b]"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#5b5140]">{u.email}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === u._id}
                      onClick={() => handleToggleActive(u)}
                      className="rounded-lg border border-[#E7CF99] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#202020] hover:bg-[#FFF8E8] disabled:opacity-50"
                    >
                      {u.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === u._id}
                      onClick={() => handleDelete(u)}
                      className="rounded-lg border border-[#F2C6C6] bg-[#FDECEC] px-3 py-1.5 text-[12px] font-semibold text-[#C0392B] hover:bg-[#fbdada] disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {PERMISSION_OPTIONS.map((perm) => {
                    const active = (u.permissions || []).includes(perm.key);
                    return (
                      <button
                        key={perm.key}
                        type="button"
                        disabled={busyId === u._id}
                        onClick={() => handleToggleUserPermission(u, perm.key)}
                        className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition ${
                          active
                            ? "border-[#202020] bg-[#202020] text-[#F5C15C]"
                            : "border-[#E7CF99] bg-white text-[#5b5140] hover:bg-[#FFF8E8]"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {perm.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
