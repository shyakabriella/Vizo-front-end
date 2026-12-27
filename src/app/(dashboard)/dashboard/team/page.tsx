"use client";

import {
  Crown,
  LoaderCircle,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import { useBusinessWorkspace } from "@/contexts/business-workspace-context";
import {
  getBusinessTeam,
  getBusinessTeamError,
  inviteBusinessMember,
  removeBusinessMember,
  revokeBusinessInvitation,
  updateBusinessMemberRole,
} from "@/services/team.service";
import type {
  BusinessInvitation,
  BusinessTeam,
  BusinessTeamMember,
  BusinessTeamRole,
  InviteBusinessMemberPayload,
} from "@/types/business-team";

const assignableRoles: Array<{
  value: InviteBusinessMemberPayload["role"];
  label: string;
  description: string;
}> = [
  {
    value: "manager",
    label: "Manager",
    description:
      "Can manage most business information and team operations.",
  },
  {
    value: "editor",
    label: "Editor",
    description:
      "Can manage business content, services and media.",
  },
  {
    value: "analyst",
    label: "Analyst",
    description:
      "Can view dashboards, audits and analytics.",
  },
];

function formatDate(
  value?: string | null,
): string {
  if (!value) {
    return "—";
  }

  const parsed = new Date(value);

  if (
    Number.isNaN(
      parsed.getTime(),
    )
  ) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "en",
    {
      dateStyle: "medium",
    },
  ).format(parsed);
}

function initials(
  name: string,
): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) =>
      part
        .charAt(0)
        .toUpperCase(),
    )
    .join("");
}

function roleLabel(
  role: BusinessTeamRole,
): string {
  return (
    role.charAt(0).toUpperCase() +
    role.slice(1)
  );
}

function roleColor(
  role: BusinessTeamRole,
): string {
  switch (role) {
    case "owner":
      return "text-violet-700";

    case "manager":
      return "text-indigo-600";

    case "editor":
      return "text-emerald-600";

    default:
      return "text-amber-600";
  }
}

function MemberRow({
  member,
  action,
  onRoleChange,
  onRemove,
}: {
  member: BusinessTeamMember;
  action: string | null;
  onRoleChange: (
    member: BusinessTeamMember,
    role: InviteBusinessMemberPayload["role"],
  ) => Promise<void>;
  onRemove: (
    member: BusinessTeamMember,
  ) => Promise<void>;
}) {
  const memberAction =
    action ===
    `member-${member.id}`;

  return (
    <div className="grid gap-3 border-b border-[#edf0f5] px-4 py-3.5 last:border-b-0 md:grid-cols-[minmax(230px,1.3fr)_minmax(220px,1fr)_150px_120px_160px] md:items-center">
      {/* MEMBER */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-900 text-[11px] font-semibold text-white">
          {member.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.avatar}
              alt={member.name}
              className="size-full object-cover"
            />
          ) : (
            initials(member.name)
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-slate-900">
              {member.name}
            </p>

            {member.is_owner ? (
              <Crown
                size={14}
                className="shrink-0 text-violet-500"
              />
            ) : null}
          </div>

          <div className="mt-1 flex items-center gap-1.5">
            <span
              className={`size-1.5 rounded-full ${
                member.is_active
                  ? "bg-emerald-500"
                  : "bg-slate-300"
              }`}
            />

            <span className="text-[11px] text-slate-400">
              {member.is_active
                ? "Active"
                : "Inactive"}
            </span>
          </div>
        </div>
      </div>

      {/* CONTACT */}
      <div className="min-w-0">
        <p
          title={member.email}
          className="truncate text-[13px] text-slate-600"
        >
          {member.email}
        </p>

        {member.phone ? (
          <p className="mt-0.5 text-[11px] text-slate-400">
            {member.phone}
          </p>
        ) : (
          <p className="mt-0.5 text-[11px] text-slate-400">
            No phone number
          </p>
        )}
      </div>

      {/* ROLE */}
      <div>
        {member.is_owner ? (
          <span
            className={`text-[12px] font-semibold ${roleColor(
              member.role,
            )}`}
          >
            {roleLabel(
              member.role,
            )}
          </span>
        ) : (
          <select
            value={member.role}
            disabled={memberAction}
            onChange={(event) =>
              void onRoleChange(
                member,
                event.target
                  .value as InviteBusinessMemberPayload["role"],
              )
            }
            className="h-9 w-full rounded-lg border border-[#dfe3ec] bg-white px-2.5 text-[12px] font-medium text-slate-700 outline-none transition focus:border-indigo-300 disabled:bg-slate-50"
          >
            {assignableRoles.map(
              (role) => (
                <option
                  key={
                    role.value
                  }
                  value={
                    role.value
                  }
                >
                  {role.label}
                </option>
              ),
            )}
          </select>
        )}
      </div>

      {/* JOINED */}
      <p className="text-[12px] text-slate-500">
        {formatDate(
          member.joined_at,
        )}
      </p>

      {/* ACTION */}
      <div className="flex items-center justify-start md:justify-end">
        {member.is_owner ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <ShieldCheck
              size={13}
            />
            Protected owner
          </span>
        ) : (
          <button
            type="button"
            disabled={memberAction}
            onClick={() =>
              void onRemove(
                member,
              )
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {memberAction ? (
              <LoaderCircle
                className="animate-spin"
                size={13}
              />
            ) : (
              <Trash2
                size={13}
              />
            )}

            Remove
          </button>
        )}
      </div>
    </div>
  );
}

function InvitationRow({
  invitation,
  action,
  onRevoke,
}: {
  invitation: BusinessInvitation;
  action: string | null;
  onRevoke: (
    invitation: BusinessInvitation,
  ) => Promise<void>;
}) {
  const invitationAction =
    action ===
    `invitation-${invitation.public_id}`;

  return (
    <div className="grid gap-3 border-b border-[#edf0f5] px-4 py-3.5 last:border-b-0 md:grid-cols-[minmax(260px,1.5fr)_140px_130px_130px_150px] md:items-center">
      <div className="flex min-w-0 items-center gap-2.5">
        <Mail
          size={14}
          className="shrink-0 text-slate-400"
        />

        <span
          title={
            invitation.email
          }
          className="truncate text-[13px] font-medium text-slate-700"
        >
          {invitation.email}
        </span>
      </div>

      <span
        className={`text-[12px] font-semibold ${roleColor(
          invitation.role,
        )}`}
      >
        {roleLabel(
          invitation.role,
        )}
      </span>

      <span className="text-[12px] font-medium text-amber-600">
        Pending
      </span>

      <span className="text-[12px] text-slate-500">
        {formatDate(
          invitation.expires_at,
        )}
      </span>

      <div className="flex md:justify-end">
        <button
          type="button"
          disabled={invitationAction}
          onClick={() =>
            void onRevoke(
              invitation,
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        >
          {invitationAction ? (
            <LoaderCircle
              className="animate-spin"
              size={13}
            />
          ) : (
            <X size={13} />
          )}

          Cancel
        </button>
      </div>
    </div>
  );
}

export default function TeamPage() {
  const {
    selectedBusiness,
    isLoading:
      businessLoading,
  } =
    useBusinessWorkspace();

  const [
    team,
    setTeam,
  ] =
    useState<
      BusinessTeam | null
    >(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    modalOpen,
    setModalOpen,
  ] = useState(false);

  const [
    action,
    setAction,
  ] =
    useState<
      string | null
    >(null);

  const [email, setEmail] =
    useState("");

  const [role, setRole] =
    useState<
      InviteBusinessMemberPayload["role"]
    >("editor");

  const [
    message,
    setMessage,
  ] = useState("");

  const [error, setError] =
    useState("");

  const loadTeam =
    useCallback(
      async (
        refresh = false,
      ) => {
        if (!selectedBusiness) {
          setTeam(null);
          setLoading(false);
          return;
        }

        try {
          if (refresh) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError("");

          const result =
            await getBusinessTeam(
              selectedBusiness.public_id,
            );

          setTeam(result);
        } catch (
          requestError
        ) {
          setError(
            getBusinessTeamError(
              requestError,
              "Business team could not be loaded.",
            ),
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [selectedBusiness],
    );

  useEffect(() => {
    const initialLoad =
      window.setTimeout(
        () => {
          void loadTeam();
        },
        0,
      );

    return () => {
      window.clearTimeout(
        initialLoad,
      );
    };
  }, [loadTeam]);

  function openInviteModal() {
    setEmail("");
    setRole("editor");
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function closeInviteModal() {
    if (
      action === "invite"
    ) {
      return;
    }

    setModalOpen(false);
    setError("");
  }

  async function submitInvitation(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!selectedBusiness) {
      return;
    }

    try {
      setAction("invite");
      setError("");
      setMessage("");

      const response =
        await inviteBusinessMember(
          selectedBusiness.public_id,
          {
            email:
              email.trim(),
            role,
          },
        );

      setModalOpen(false);

      setMessage(
        response.message ||
          "Invitation sent successfully.",
      );

      await loadTeam(true);
    } catch (
      requestError
    ) {
      setError(
        getBusinessTeamError(
          requestError,
          "The invitation could not be sent.",
        ),
      );
    } finally {
      setAction(null);
    }
  }

  async function changeMemberRole(
    member: BusinessTeamMember,
    newRole: InviteBusinessMemberPayload["role"],
  ) {
    if (
      !selectedBusiness ||
      member.role === newRole
    ) {
      return;
    }

    try {
      setAction(
        `member-${member.id}`,
      );
      setError("");
      setMessage("");

      const response =
        await updateBusinessMemberRole(
          selectedBusiness.public_id,
          member.id,
          newRole,
        );

      setMessage(
        response.message ||
          "Team member updated.",
      );

      await loadTeam(true);
    } catch (
      requestError
    ) {
      setError(
        getBusinessTeamError(
          requestError,
          "The member role could not be changed.",
        ),
      );

      await loadTeam(true);
    } finally {
      setAction(null);
    }
  }

  async function removeMember(
    member: BusinessTeamMember,
  ) {
    if (!selectedBusiness) {
      return;
    }

    const confirmed =
      window.confirm(
        `Remove ${member.name} from ${selectedBusiness.name}?`,
      );

    if (!confirmed) {
      return;
    }

    try {
      setAction(
        `member-${member.id}`,
      );
      setError("");
      setMessage("");

      const response =
        await removeBusinessMember(
          selectedBusiness.public_id,
          member.id,
        );

      setMessage(
        response.message ||
          "Team member removed.",
      );

      await loadTeam(true);
    } catch (
      requestError
    ) {
      setError(
        getBusinessTeamError(
          requestError,
          "The team member could not be removed.",
        ),
      );
    } finally {
      setAction(null);
    }
  }

  async function revokeInvitation(
    invitation: BusinessInvitation,
  ) {
    if (!selectedBusiness) {
      return;
    }

    const confirmed =
      window.confirm(
        `Cancel the invitation sent to ${invitation.email}?`,
      );

    if (!confirmed) {
      return;
    }

    try {
      setAction(
        `invitation-${invitation.public_id}`,
      );
      setError("");
      setMessage("");

      const response =
        await revokeBusinessInvitation(
          selectedBusiness.public_id,
          invitation.public_id,
        );

      setMessage(
        response.message ||
          "Invitation cancelled.",
      );

      await loadTeam(true);
    } catch (
      requestError
    ) {
      setError(
        getBusinessTeamError(
          requestError,
          "The invitation could not be cancelled.",
        ),
      );
    } finally {
      setAction(null);
    }
  }

  if (
    businessLoading ||
    loading
  ) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-indigo-500"
            size={28}
          />

          <p className="mt-3 text-[13px] text-slate-500">
            Loading team
            members...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedBusiness) {
    return (
      <div className="mx-auto max-w-2xl border border-slate-200 bg-white px-6 py-10 text-center">
        <Users
          className="mx-auto text-slate-300"
          size={32}
        />

        <h1 className="mt-3 text-[18px] font-semibold text-slate-900">
          No business selected
        </h1>

        <p className="mt-1 text-[13px] text-slate-500">
          Select a business
          before managing its
          team.
        </p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="border border-red-200 bg-red-50 px-5 py-5">
        <p className="text-[14px] font-semibold text-red-800">
          Team members
          unavailable
        </p>

        <p className="mt-1 text-[13px] text-red-700">
          {error ||
            "Please try again."}
        </p>

        <button
          type="button"
          onClick={() =>
            void loadTeam()
          }
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-red-700 px-4 text-[12px] font-semibold text-white"
        >
          <RefreshCw
            size={14}
          />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] pb-8">
      {/* HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.15em] text-indigo-500">
            Team members
          </p>

          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] text-slate-900">
            {
              selectedBusiness.name
            }
          </h1>

          <p className="mt-1.5 text-[14px] text-slate-500">
            Manage who can access
            and work on this
            business.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() =>
              void loadTeam(true)
            }
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[13px] font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh
          </button>

          <button
            type="button"
            onClick={
              openInviteModal
            }
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-[13px] font-semibold text-white transition hover:bg-indigo-600"
          >
            <Plus size={15} />
            Invite member
          </button>
        </div>
      </div>

      {/* SUCCESS TOAST */}
      {message ? (
        <div className="fixed right-5 top-24 z-[110] flex max-w-sm items-start gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 shadow-lg">
          <ShieldCheck
            className="mt-0.5 shrink-0 text-emerald-600"
            size={16}
          />

          <p className="flex-1 text-[13px] text-slate-700">
            {message}
          </p>

          <button
            type="button"
            onClick={() =>
              setMessage("")
            }
            className="text-slate-400 hover:text-slate-700"
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      {error &&
      !modalOpen ? (
        <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      ) : null}

      {/* SUMMARY STRIP */}
      <section className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white lg:grid-cols-[180px_190px_minmax(0,1fr)]">
        <div className="px-5 py-3.5">
          <p className="text-[11px] text-slate-400">
            Team members
          </p>

          <p className="mt-1 text-[20px] font-semibold text-slate-900">
            {
              team.members
                .length
            }
          </p>
        </div>

        <div className="border-l border-[#edf0f5] px-5 py-3.5">
          <p className="text-[11px] text-slate-400">
            Pending invitations
          </p>

          <p className="mt-1 text-[20px] font-semibold text-slate-900">
            {
              team
                .pending_invitations
                .length
            }
          </p>
        </div>

        <div className="col-span-2 border-t border-[#edf0f5] px-5 py-3.5 lg:col-span-1 lg:border-l lg:border-t-0">
          <p className="text-[11px] text-slate-400">
            Business owner
          </p>

          <div className="mt-1 flex items-center gap-2">
            <Crown
              size={14}
              className="text-violet-500"
            />

            <p className="truncate text-[14px] font-semibold text-slate-900">
              {team.owner.name}
            </p>

            <span className="text-[11px] text-slate-400">
              · Protected
            </span>
          </div>
        </div>
      </section>

      {/* TEAM WORKSPACE */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#e2e5ed] bg-white">
        {/* CURRENT TEAM */}
        <div>
          <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">
                Current team
              </h2>

              <p className="mt-0.5 text-[12px] text-slate-400">
                Change member
                roles or remove
                access.
              </p>
            </div>

            <span className="text-[12px] text-slate-400">
              {
                team.members
                  .length
              }{" "}
              {team.members
                .length === 1
                ? "member"
                : "members"}
            </span>
          </div>

          {/* DESKTOP TABLE HEADER */}
          <div className="hidden border-b border-[#edf0f5] bg-slate-50/60 px-4 py-2 md:grid md:grid-cols-[minmax(230px,1.3fr)_minmax(220px,1fr)_150px_120px_160px] md:gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Member
            </span>

            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Contact
            </span>

            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Role
            </span>

            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Joined
            </span>

            <span className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Access
            </span>
          </div>

          <div>
            {team.members.map(
              (member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  action={action}
                  onRoleChange={
                    changeMemberRole
                  }
                  onRemove={
                    removeMember
                  }
                />
              ),
            )}
          </div>
        </div>

        {/* INVITATIONS */}
        <div className="border-t border-[#e2e5ed]">
          <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">
                Pending invitations
              </h2>

              <p className="mt-0.5 text-[12px] text-slate-400">
                Invitations expire
                automatically after
                seven days.
              </p>
            </div>

            <span className="text-[12px] text-slate-400">
              {
                team
                  .pending_invitations
                  .length
              }{" "}
              pending
            </span>
          </div>

          {team
            .pending_invitations
            .length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-4 text-[13px] text-slate-400">
              <Mail size={14} />
              No pending
              invitations.
            </div>
          ) : (
            <>
              <div className="hidden border-b border-[#edf0f5] bg-slate-50/60 px-4 py-2 md:grid md:grid-cols-[minmax(260px,1.5fr)_140px_130px_130px_150px] md:gap-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Email
                </span>

                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Role
                </span>

                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Status
                </span>

                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Expires
                </span>

                <span className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Action
                </span>
              </div>

              {team.pending_invitations.map(
                (
                  invitation,
                ) => (
                  <InvitationRow
                    key={
                      invitation.public_id
                    }
                    invitation={
                      invitation
                    }
                    action={action}
                    onRevoke={
                      revokeInvitation
                    }
                  />
                ),
              )}
            </>
          )}
        </div>
      </section>

      {/* INVITE MODAL */}
      {modalOpen ? (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={
              submitInvitation
            }
            className="w-full max-w-[620px] overflow-hidden rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-[#e5e8ef] px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-500">
                  Team access
                </p>

                <h2 className="mt-1 text-[19px] font-semibold text-slate-900">
                  Invite team member
                </h2>

                <p className="mt-1 text-[13px] text-slate-500">
                  Send an email
                  invitation and choose
                  the access level.
                </p>
              </div>

              <button
                type="button"
                onClick={
                  closeInviteModal
                }
                className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-5">
              {error ? (
                <div className="mb-4 border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700">
                  {error}
                </div>
              ) : null}

              <label className="block">
                <span className="text-[12px] font-semibold text-slate-700">
                  Email address
                </span>

                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  disabled={
                    action ===
                    "invite"
                  }
                  onChange={(
                    event,
                  ) =>
                    setEmail(
                      event.target
                        .value,
                    )
                  }
                  placeholder="member@example.com"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe3ec] px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50 disabled:bg-slate-50"
                />
              </label>

              <div className="mt-5">
                <p className="text-[12px] font-semibold text-slate-700">
                  Member role
                </p>

                <div className="mt-2 divide-y divide-[#edf0f5] overflow-hidden rounded-lg border border-[#e2e5ed]">
                  {assignableRoles.map(
                    (item) => (
                      <label
                        key={
                          item.value
                        }
                        className={`flex cursor-pointer items-start gap-3 px-3.5 py-3 transition ${
                          role ===
                          item.value
                            ? "bg-indigo-50/60"
                            : "bg-white hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={
                            item.value
                          }
                          checked={
                            role ===
                            item.value
                          }
                          disabled={
                            action ===
                            "invite"
                          }
                          onChange={() =>
                            setRole(
                              item.value,
                            )
                          }
                          className="mt-1"
                        />

                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold text-slate-800">
                            {
                              item.label
                            }
                          </span>

                          <span className="mt-0.5 block text-[12px] leading-5 text-slate-500">
                            {
                              item.description
                            }
                          </span>
                        </span>
                      </label>
                    ),
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e5e8ef] bg-slate-50/60 px-5 py-3.5">
              <button
                type="button"
                onClick={
                  closeInviteModal
                }
                className="h-9 rounded-lg border border-[#dfe3ec] bg-white px-4 text-[12px] font-semibold text-slate-700"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  action ===
                  "invite"
                }
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-500 px-4 text-[12px] font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
              >
                {action ===
                "invite" ? (
                  <LoaderCircle
                    className="animate-spin"
                    size={14}
                  />
                ) : (
                  <UserPlus
                    size={14}
                  />
                )}

                {action ===
                "invite"
                  ? "Sending..."
                  : "Send invitation"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
