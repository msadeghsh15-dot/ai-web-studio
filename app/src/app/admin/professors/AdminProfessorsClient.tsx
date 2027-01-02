"use client";

import { useState } from "react";
import { CheckCircle2, GraduationCap, Mail, Phone, XCircle } from "lucide-react";

type ProfessorItem = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
};

type AssignmentItem = {
  id: string;
  professorName: string;
  professorEmail: string;
  courseTitle: string;
  instructorName: string;
  approvalStatus: "pending" | "approved" | "rejected";
  createdAt: string;
};

export default function AdminProfessorsClient({
  professors,
  initialAssignments,
}: {
  professors: ProfessorItem[];
  initialAssignments: AssignmentItem[];
}) {
  const [assignments, setAssignments] = useState(initialAssignments);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function updateStatus(assignmentId: string, status: "approved" | "rejected") {
    setBusyId(assignmentId);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/professors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ assignmentId, status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "خطا در تغییر وضعیت.");
      }
      setAssignments((prev) =>
        prev.map((a) => (a.id === assignmentId ? { ...a, approvalStatus: status } : a))
      );
      setNotice(status === "approved" ? "دسترسی استاد به این درس تأیید شد." : "درخواست استاد رد شد.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "خطا در عملیات.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {notice && (
        <p
          role="status"
          className="rounded-2xl border border-brand/40 bg-surface px-4 py-3 text-xs font-bold text-brand"
        >
          {notice}
        </p>
      )}

      {/* Course Approval Requests */}
      <section className="luxury-panel rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-ink">
          درخواست‌ها و دروس تخصیص‌داده‌شده اساتید ({assignments.length.toLocaleString("fa-IR")})
        </h2>

        {assignments.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            هنوز درخواستی از طرف اساتید ثبت نشده است.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {assignments.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-recessed/50 p-4 text-xs"
              >
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-ink">
                    {row.professorName} — {row.courseTitle}
                  </p>
                  <p dir="ltr" className="font-mono text-[11px] text-muted">
                    {row.professorEmail}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      row.approvalStatus === "approved"
                        ? "bg-progress/15 text-progress"
                        : row.approvalStatus === "rejected"
                          ? "bg-line text-muted"
                          : "bg-amber/20 text-ink"
                    }`}
                  >
                    {row.approvalStatus === "approved"
                      ? "تأییدشده"
                      : row.approvalStatus === "rejected"
                        ? "ردشده"
                        : "در انتظار تأیید"}
                  </span>

                  {row.approvalStatus !== "approved" && (
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void updateStatus(row.id, "approved")}
                      className="btn-luxury-primary inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 text-xs font-bold"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      تأیید
                    </button>
                  )}

                  {row.approvalStatus !== "rejected" && (
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void updateStatus(row.id, "rejected")}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-line bg-paper px-3 text-xs font-bold text-muted hover:text-ink"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      رد
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Registered Professors Directory */}
      <section className="luxury-panel rounded-3xl p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <GraduationCap className="h-5 w-5 text-brand" aria-hidden="true" />
          لیست اساتید ثبت‌نام‌شده ({professors.length.toLocaleString("fa-IR")})
        </h2>

        {professors.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            هنوز حساب استادی در سایت ثبت نشده است.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {professors.map((p) => (
              <div key={p.id} className="luxury-card-soft rounded-2xl p-4 text-xs">
                <p className="text-sm font-extrabold text-ink">{p.fullName}</p>
                <div className="mt-2 space-y-1 text-muted">
                  <p dir="ltr" className="flex items-center gap-1.5 font-mono">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {p.email}
                  </p>
                  <p dir="ltr" className="flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {p.phone || "ثبت نشده"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
