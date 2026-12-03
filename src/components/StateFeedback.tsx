"use client";

import { AlertCircle, FolderOpen, Loader2, RefreshCw } from "lucide-react";

export function LoadingState({
  message = "กำลังโหลดข้อมูล...",
}: {
  message?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs"
    >
      <Loader2 className="h-9 w-9 animate-spin text-indigo-600" />
      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function ErrorState({
  message = "เกิดข้อผิดพลาดในการโหลดข้อมูล",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center"
    >
      <AlertCircle className="h-9 w-9 text-rose-600" />
      <p className="mt-3 text-sm font-semibold text-rose-900">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 transition"
        >
          <RefreshCw className="h-4 w-4" />
          ลองใหม่อีกครั้ง
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = "ยังไม่มีข้อมูลในส่วนนี้",
  description = "เริ่มต้นใช้งานหรือเพิ่มข้อมูลใหม่เพื่อแสดงผลที่นี่",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <FolderOpen className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-base font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
