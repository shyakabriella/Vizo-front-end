"use client";

import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import { useAuth } from "@/hooks/use-auth";
import { getApiErrorMessage } from "@/lib/api";
import { adminUserService } from "@/services/admin-user.service";
import type {
  AdminUser,
  AdminUserFilters,
  AdminUserPagination,
} from "@/types/admin-user";
import type { UserRole } from "@/types/auth";

const roles: Array<{
  value: "" | UserRole;
  label: string;
}> = [
  { value: "", label: "All roles" },
  { value: "super_admin", label: "Super admin" },
  { value: "business_owner", label: "Business owner" },
  ...(process.env.NEXT_PUBLIC_VIZO_DOMAINS_ENABLED === "true"
    ? [{ value: "customer" as const, label: "Domain customer" }]
    : []),
  { value: "manager", label: "Manager" },
  { value: "content_editor", label: "Content editor" },
  { value: "analyst", label: "Analyst" },
];

const statuses = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
] as const;

function formatRole(
  role: string,
): string {
  return role
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1),
    )
    .join(" ");
}

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(
    "en",
    {
      dateStyle: "medium",
      timeStyle: "short",
    },
  ).format(new Date(value));
}

function initials(
  name: string,
): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase(),
    )
    .join("");
}

function roleClass(
  role: UserRole,
): string {
  switch (role) {
    case "super_admin":
      return "bg-violet-50 text-violet-600";

    case "business_owner":
      return "bg-indigo-50 text-indigo-600";

    case "manager":
      return "bg-blue-50 text-blue-600";

    case "content_editor":
      return "bg-emerald-50 text-emerald-600";

    default:
      return "bg-amber-50 text-amber-600";
  }
}

function StatusBadge({
  active,
}: {
  active: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-600"
          : "bg-red-50 text-red-600"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-red-500"
        }`}
      />

      {active
        ? "Active"
        : "Suspended"}
    </span>
  );
}

function UserAvatar({
  user,
  large = false,
}: {
  user: AdminUser;
  large?: boolean;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-lg bg-indigo-950 font-semibold text-white ${
        large
          ? "size-12 text-[14px]"
          : "size-9 text-[11px]"
      }`}
    >
      {initials(user.name)}
    </span>
  );
}

function EmptyUsers() {
  return (
    <div className="px-6 py-12 text-center">
      <span className="mx-auto grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-400">
        <Users size={19} />
      </span>

      <h2 className="mt-3 text-[14px] font-semibold text-slate-900">
        No users found
      </h2>

      <p className="mx-auto mt-1 max-w-md text-[12px] text-slate-500">
        No user accounts match the current search and filters.
      </p>
    </div>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="border-b border-[#edf0f5] py-3 last:border-b-0">
      <div className="flex items-start gap-3">
        <Icon
          size={14}
          className="mt-0.5 shrink-0 text-slate-400"
        />

        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
            {label}
          </p>

          <p className="mt-1 break-words text-[12px] font-medium text-slate-700">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function AccountActions({ user, onSaved }: { user: AdminUser; onSaved: (user: AdminUser) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim().toLowerCase();
    if (editing && email !== user.email &&
        !window.confirm("Changing the email signs the user out and clears email verification. Save this change?")) return;
    if (!editing && !window.confirm(`Send a password reset link to ${user.email}?`)) return;
    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      if (editing) {
        const updated = await adminUserService.update(user.id, {
          name: String(data.get("name")).trim(),
          email,
          phone: String(data.get("phone")).trim() || null,
        });
        onSaved(updated);
        setEditing(false);
        setMessage("User information saved.");
      } else {
        setMessage(await adminUserService.sendReset(user));
      }
    } catch (error) {
      setFailed(true);
      setMessage(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 border-t border-slate-200 pt-4 text-xs text-slate-700">
      {editing && (
        <div className="mb-3 grid gap-3 sm:grid-cols-3">
          {(["name", "email", "phone"] as const).map(field => (
            <label key={field} className="font-medium capitalize">
              {field}
              <input name={field} defaultValue={user[field] ?? ""} disabled={busy}
                type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
                required={field !== "phone"} maxLength={field === "phone" ? 30 : 255}
                className="mt-1 block w-full text-base sm:text-xs rounded-lg border border-slate-300 px-3 py-2 font-normal normal-case focus:outline-indigo-500" />
            </label>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2 max-sm:[&>button]:min-h-11 max-sm:text-sm sm:flex-row">
        <button type="button" disabled={busy} onClick={() => { setEditing(!editing); setMessage(""); }}
          className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">
          {editing ? "Cancel" : "Edit user"}
        </button>
        {(editing || user.is_active) && (
          <button type="submit" disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {busy ? "Please wait…" : editing ? "Save changes" : "Send password reset link"}
          </button>
        )}
      </div>
      {message && <p role="status" className={failed ? "mt-2 text-red-700" : "mt-2 text-emerald-700"}>{message}</p>}
    </form>
  );
}

interface UserDetailsModalProps {
  onSaved: (user: AdminUser) => void;
  user: AdminUser | null;
  loading: boolean;
  onClose: () => void;
  onChangeStatus: (
    user: AdminUser,
  ) => void;
  canChangeStatus: boolean;
}

function UserDetailsModal({
  user,
  loading,
  onClose,
  onChangeStatus,
  canChangeStatus,
  onSaved,
}: UserDetailsModalProps) {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-end sm:place-items-center bg-slate-950/35 sm:p-4">
      <div className="min-w-0 w-full max-w-[720px] max-h-[94dvh] overflow-y-auto overscroll-contain rounded-t-2xl pb-[env(safe-area-inset-bottom)] sm:rounded-xl sm:pb-0 bg-white shadow-xl">
        <div className="sticky top-0 z-10 bg-white flex items-start justify-between border-b border-[#e5e8ef] px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-500">
              User account
            </p>

            <h2 className="mt-1 text-[18px] font-semibold text-slate-900">
              User information
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="grid size-11 sm:size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close user information"
          >
            <X size={16} />
          </button>
        </div>

        {loading || !user ? (
          <div className="grid min-h-[340px] place-items-center">
            <Loader2
              size={24}
              className="animate-spin text-indigo-500"
            />
          </div>
        ) : (
          <>
            <div className="px-5 py-4">
              <div className="flex items-center gap-3 border-b border-[#edf0f5] pb-4">
                <UserAvatar
                  user={user}
                  large
                />

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[16px] font-semibold text-slate-900">
                    {user.name}
                  </h3>

                  <p className="mt-0.5 break-all text-[12px] text-slate-500">
                    {user.email}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      active={
                        user.is_active
                      }
                    />

                    {user.roles.map(
                      (role) => (
                        <span
                          key={role}
                          className={`rounded-md px-2 py-1 text-[10px] font-semibold ${roleClass(
                            role,
                          )}`}
                        >
                          {formatRole(
                            role,
                          )}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </div>

              {canChangeStatus && <AccountActions key={user.id} user={user} onSaved={onSaved} />}
              <div className="grid gap-x-6 sm:grid-cols-2">
                <DetailItem
                  icon={Mail}
                  label="Email"
                  value={user.email}
                />

                <DetailItem
                  icon={Phone}
                  label="Phone"
                  value={
                    user.phone ||
                    "Not provided"
                  }
                />

                <DetailItem
                  icon={ShieldCheck}
                  label="Email verification"
                  value={
                    user.email_verified_at
                      ? "Verified"
                      : "Not verified"
                  }
                />

                <DetailItem
                  icon={CalendarDays}
                  label="Registered"
                  value={formatDate(
                    user.created_at,
                  )}
                />

                <DetailItem
                  icon={CalendarDays}
                  label="Last login"
                  value={formatDate(
                    user.last_login_at,
                  )}
                />

                <DetailItem
                  icon={Building2}
                  label="Owned businesses"
                  value={String(
                    user.owned_businesses_count ??
                      0,
                  )}
                />

                <DetailItem
                  icon={Building2}
                  label="Business memberships"
                  value={String(
                    user.businesses_count ??
                      0,
                  )}
                />

                <DetailItem
                  icon={ShieldCheck}
                  label="Language / timezone"
                  value={`${user.language.toUpperCase()} · ${user.timezone}`}
                />
              </div>

            </div>

            <div className="flex items-center justify-between border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
              {!canChangeStatus ? (
                <p className="text-[11px] text-slate-500">
                  Protected administrator account
                </p>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600"
                >
                  Close
                </button>

                {canChangeStatus ? (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStatus(
                        user,
                      )
                    }
                    className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[12px] font-semibold ${
                      user.is_active
                        ? "bg-red-50 text-red-600 hover:bg-red-100"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {user.is_active ? (
                      <UserX
                        size={14}
                      />
                    ) : (
                      <UserCheck
                        size={14}
                      />
                    )}

                    {user.is_active
                      ? "Suspend"
                      : "Reactivate"}
                  </button>
                ) : null}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const {
    user: authenticatedUser,
  } = useAuth();

  const [
    users,
    setUsers,
  ] =
    useState<AdminUser[]>(
      [],
    );

  const [
    pagination,
    setPagination,
  ] =
    useState<AdminUserPagination>(
      {
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 0,
      },
    );

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    status,
    setStatus,
  ] =
    useState<
      AdminUserFilters["status"]
    >("");

  const [
    role,
    setRole,
  ] =
    useState<
      AdminUserFilters["role"]
    >("");

  const [
    appliedFilters,
    setAppliedFilters,
  ] =
    useState<AdminUserFilters>({
      page: 1,
      per_page: 15,
    });

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    pageError,
    setPageError,
  ] = useState("");

  const [
    successMessage,
    setSuccessMessage,
  ] = useState("");

  const [
    selectedUser,
    setSelectedUser,
  ] =
    useState<AdminUser | null>(
      null,
    );

  const [
    detailsOpen,
    setDetailsOpen,
  ] = useState(false);

  const [
    detailsLoading,
    setDetailsLoading,
  ] = useState(false);

  const [
    confirmUser,
    setConfirmUser,
  ] =
    useState<AdminUser | null>(
      null,
    );

  const [
    updatingStatus,
    setUpdatingStatus,
  ] = useState(false);

  const loadUsers =
    useCallback(
      async (
        filters: AdminUserFilters,
        refresh = false,
      ) => {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setPageError("");

        try {
          const data =
            await adminUserService.list(
              filters,
            );

          setUsers(
            data.users,
          );

          setPagination(
            data.pagination,
          );
        } catch (error) {
          setPageError(
            getApiErrorMessage(
              error,
              "Unable to load platform users.",
            ),
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [],
    );

  useEffect(() => {
    const timer =
      window.setTimeout(
        () => {
          void loadUsers(
            appliedFilters,
          );
        },
        0,
      );

    return () => {
      window.clearTimeout(
        timer,
      );
    };
  }, [
    appliedFilters,
    loadUsers,
  ]);

  function applyFilters(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setFiltersOpen(false);
    setAppliedFilters({
      search: search.trim(),
      status,
      role,
      page: 1,
      per_page: 15,
    });
  }

  function resetFilters() {
    setFiltersOpen(false);
    setSearch("");
    setStatus("");
    setRole("");

    setAppliedFilters({
      page: 1,
      per_page: 15,
    });
  }

  function changePage(
    page: number,
  ) {
    if (
      page < 1 ||
      page >
        pagination.last_page ||
      page ===
        pagination.current_page
    ) {
      return;
    }

    setAppliedFilters(
      (current) => ({
        ...current,
        page,
      }),
    );
  }

  async function openUserDetails(
    userId: number,
  ) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setSelectedUser(null);

    try {
      const user =
        await adminUserService.show(
          userId,
        );

      setSelectedUser(user);
    } catch (error) {
      setDetailsOpen(false);

      setPageError(
        getApiErrorMessage(
          error,
          "Unable to load user information.",
        ),
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  function canChangeStatus(
    user: AdminUser,
  ): boolean {
    return (
      user.id !==
        authenticatedUser?.id &&
      !user.roles.includes(
        "super_admin",
      )
    );
  }

  async function updateStatus() {
    if (!confirmUser) {
      return;
    }

    setUpdatingStatus(true);
    setPageError("");
    setSuccessMessage("");

    try {
      const response =
        await adminUserService.updateStatus(
          confirmUser.id,
          !confirmUser.is_active,
        );

      setSuccessMessage(
        response.message,
      );

      setConfirmUser(null);

      if (
        selectedUser?.id ===
        response.data.user.id
      ) {
        setSelectedUser(
          response.data.user,
        );
      }

      await loadUsers(
        appliedFilters,
        true,
      );
    } catch (error) {
      setPageError(
        getApiErrorMessage(
          error,
          "Unable to update the user account.",
        ),
      );

      setConfirmUser(null);
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <main className="px-3 py-4 sm:px-8 sm:py-7">
      <div className="mx-auto w-full max-w-[1500px]">
        {/* HEADER */}
        <div className="flex items-center justify-between gap-3 sm:items-end">
          <div>
            <p className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.17em] text-indigo-500">
              Administration
            </p>

            <h1 className="sm:mt-2 text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-slate-900">
              <span className="sm:hidden">Users</span><span className="hidden sm:inline">User management</span>
            </h1>

            <p className="hidden sm:block mt-1.5 text-[13px] text-slate-500">
              Search accounts, review user information and manage account access across Vizo.
            </p>
          </div>

          <button
            type="button"
            aria-label="Refresh users" disabled={refreshing}
            onClick={() =>
              void loadUsers(
                appliedFilters,
                true,
              )
            }
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* SUCCESS */}
        {successMessage ? (
          <div className="fixed right-5 top-24 z-[120] flex max-w-sm items-start gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 shadow-lg">
            <CheckCircle2
              size={16}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            <p className="flex-1 text-[12px] text-slate-700">
              {successMessage}
            </p>

            <button
              type="button"
              onClick={() =>
                setSuccessMessage(
                  "",
                )
              }
              className="text-slate-400 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        {pageError ? (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
            {pageError}
          </div>
        ) : null}

        <p className="text-xs text-slate-500 sm:hidden" aria-live="polite">
          {loading ? "Loading…" : `${pagination.total.toLocaleString()} accounts`}
        </p>
        {/* FILTERS */}
        <form
          onSubmit={applyFilters}
          className="mt-3 grid grid-cols-[minmax(0,1fr)_44px] gap-2 sm:mt-6 sm:grid-cols-1 sm:rounded-xl sm:border sm:border-[#e2e5ed] sm:bg-white sm:p-3 lg:grid-cols-[minmax(320px,1fr)_180px_190px_auto]"
        >
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search" aria-label="Search users" enterKeyHint="search"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value,
                )
              }
              placeholder="Name, email or phone"
              className="h-11 sm:h-10 w-full rounded-lg border border-[#dfe3ec] bg-white pl-10 pr-10 text-base sm:text-[12px] text-slate-700 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50"
            />
            <button type="submit" aria-label="Search" className="absolute inset-y-0 right-0 grid w-11 place-items-center text-indigo-600 sm:hidden">
              <ChevronRight size={20} />
            </button>
          </div>
          <button type="button" aria-label="Filters" aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(open => !open)}
            className={`grid size-11 place-items-center rounded-lg border sm:hidden ${filtersOpen || appliedFilters.status || appliedFilters.role ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
            <Filter size={18} />
          </button>
          <div className={`col-span-2 grid-cols-2 gap-2 sm:contents ${filtersOpen ? "grid" : "hidden"}`}>
          <select aria-label="Account status"
            value={status}
            onChange={(event) =>
              setStatus(
                event.target
                  .value as AdminUserFilters["status"],
              )
            }
            className="min-w-0 h-11 sm:h-10 rounded-lg border border-[#dfe3ec] bg-white px-3 text-base sm:text-[12px] text-slate-700 outline-none focus:border-indigo-300"
          >
            {statuses.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ),
            )}
          </select>

          <select aria-label="Role"
            value={role}
            onChange={(event) =>
              setRole(
                event.target
                  .value as AdminUserFilters["role"],
              )
            }
            className="min-w-0 h-11 sm:h-10 rounded-lg border border-[#dfe3ec] bg-white px-3 text-base sm:text-[12px] text-slate-700 outline-none focus:border-indigo-300"
          >
            {roles.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ),
            )}
          </select>

          <div className="col-span-2 flex gap-2 sm:col-auto">
            <button
              type="submit"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white transition hover:bg-indigo-600"
            >
              <Filter size={14} />
              Apply
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#dfe3ec] bg-white text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
              aria-label="Reset filters"
            >
              <X size={14} />
            </button>
          </div>
          </div>
        </form>

        {/* USERS WORKSPACE */}
        <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
          <div className="hidden sm:flex items-center justify-between border-b border-[#edf0f5] px-4 py-3">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">
                Users
              </h2>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Platform accounts and access status
              </p>
            </div>

            <div className="text-right">
              <p className="text-[12px] font-medium text-slate-600">
                {pagination.total.toLocaleString()} users
              </p>

              <p className="mt-0.5 text-[10px] text-slate-400">
                Page {pagination.current_page} of {pagination.last_page}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid min-h-[300px] place-items-center">
              <div className="text-center">
                <Loader2
                  size={23}
                  className="mx-auto animate-spin text-indigo-500"
                />

                <p className="mt-3 text-[12px] text-slate-500">
                  Loading users...
                </p>
              </div>
            </div>
          ) : users.length === 0 ? (
            <EmptyUsers />
          ) : (
            <>
              {/* DESKTOP */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[920px]">
                  <thead className="bg-slate-50/70">
                    <tr className="text-left">
                      <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        User
                      </th>

                      <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Role
                      </th>

                      <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Businesses
                      </th>

                      <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Status
                      </th>

                      <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Registered
                      </th>

                      <th className="px-4 py-2.5 text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#edf0f5]">
                    {users.map(
                      (user) => (
                        <tr
                          key={user.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                user={
                                  user
                                }
                              />

                              <div className="min-w-0">
                                <p className="max-w-64 truncate text-[13px] font-semibold text-slate-900">
                                  {
                                    user.name
                                  }
                                </p>

                                <p className="mt-0.5 max-w-64 truncate text-[11px] text-slate-400">
                                  {
                                    user.email
                                  }
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {user.roles.map(
                                (
                                  item,
                                ) => (
                                  <span
                                    key={
                                      item
                                    }
                                    className={`rounded-md px-2 py-1 text-[10px] font-semibold ${roleClass(
                                      item,
                                    )}`}
                                  >
                                    {formatRole(
                                      item,
                                    )}
                                  </span>
                                ),
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-[12px] font-medium text-slate-700">
                            {user.owned_businesses_count ??
                              0}
                          </td>

                          <td className="px-4 py-3">
                            <StatusBadge
                              active={
                                user.is_active
                              }
                            />
                          </td>

                          <td className="px-4 py-3 text-[11px] text-slate-500">
                            {formatDate(
                              user.created_at,
                            )}
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  void openUserDetails(
                                    user.id,
                                  )
                                }
                                className="grid size-8 place-items-center rounded-md text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                                aria-label={`View ${user.name}`}
                              >
                                <Eye
                                  size={
                                    14
                                  }
                                />
                              </button>

                              {canChangeStatus(
                                user,
                              ) ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmUser(
                                      user,
                                    )
                                  }
                                  className={`grid size-8 place-items-center rounded-md transition ${
                                    user.is_active
                                      ? "text-slate-400 hover:bg-red-50 hover:text-red-600"
                                      : "text-emerald-600 hover:bg-emerald-50"
                                  }`}
                                  aria-label={
                                    user.is_active
                                      ? `Suspend ${user.name}`
                                      : `Reactivate ${user.name}`
                                  }
                                >
                                  {user.is_active ? (
                                    <UserX
                                      size={
                                        14
                                      }
                                    />
                                  ) : (
                                    <UserCheck
                                      size={
                                        14
                                      }
                                    />
                                  )}
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>

              {/* MOBILE */}
              <div className="divide-y divide-[#edf0f5] md:hidden">
                {users.map(
                  (user) => (
                    <button key={user.id} type="button"
                      onClick={() => void openUserDetails(user.id)}
                      className="flex w-full items-center gap-2 px-3 py-3.5 text-left active:bg-indigo-50">
                      <UserAvatar user={user} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{user.name}</span>
                        <span className="block truncate text-xs text-slate-500">{user.email}</span>
                      </span>
                      <StatusBadge active={user.is_active} />
                      <ChevronRight size={16} className="shrink-0 text-slate-400" />
                    </button>
                  ),
                )}
              </div>
            </>
          )}
        </section>

        {/* PAGINATION */}
        {pagination.last_page >
        1 ? (
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={
                pagination.current_page <=
                1
              }
              onClick={() =>
                changePage(
                  pagination.current_page -
                    1,
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft
                size={13}
              />
              Previous
            </button>

            <span className="grid min-w-9 place-items-center rounded-lg bg-indigo-500 px-3 py-2 text-[11px] font-semibold text-white">
              {
                pagination.current_page
              }
            </span>

            <button
              type="button"
              disabled={
                pagination.current_page >=
                pagination.last_page
              }
              onClick={() =>
                changePage(
                  pagination.current_page +
                    1,
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe3ec] bg-white px-3 text-[11px] font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight
                size={13}
              />
            </button>
          </div>
        ) : null}
      </div>

      {detailsOpen ? (
        <UserDetailsModal
          onSaved={(updated) => {
            setSelectedUser(current => current?.id === updated.id ? updated : current);
            void loadUsers(appliedFilters, true);
          }}
          user={selectedUser}
          loading={
            detailsLoading
          }
          onClose={() => {
            setDetailsOpen(false);
            setSelectedUser(
              null,
            );
          }}
          onChangeStatus={
            setConfirmUser
          }
          canChangeStatus={
            selectedUser
              ? canChangeStatus(
                  selectedUser,
                )
              : false
          }
        />
      ) : null}

      {/* CONFIRM STATUS */}
      {confirmUser ? (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[410px] overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="px-5 py-5">
              <span
                className={`grid size-9 place-items-center rounded-lg ${
                  confirmUser.is_active
                    ? "bg-red-50 text-red-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {confirmUser.is_active ? (
                  <UserX
                    size={17}
                  />
                ) : (
                  <UserCheck
                    size={17}
                  />
                )}
              </span>

              <h2 className="mt-4 text-[17px] font-semibold text-slate-900">
                {confirmUser.is_active
                  ? "Suspend this user?"
                  : "Reactivate this user?"}
              </h2>

              <p className="mt-2 text-[12px] leading-5 text-slate-500">
                {confirmUser.is_active
                  ? `${confirmUser.name} will immediately lose access and active sessions will be removed.`
                  : `${confirmUser.name} will be allowed to sign in to Vizo again.`}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
              <button
                type="button"
                disabled={
                  updatingStatus
                }
                onClick={() =>
                  setConfirmUser(
                    null,
                  )
                }
                className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  updatingStatus
                }
                onClick={() =>
                  void updateStatus()
                }
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[12px] font-semibold text-white disabled:opacity-60 ${
                  confirmUser.is_active
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {updatingStatus ? (
                  <Loader2
                    size={13}
                    className="animate-spin"
                  />
                ) : null}

                {confirmUser.is_active
                  ? "Suspend user"
                  : "Reactivate user"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
