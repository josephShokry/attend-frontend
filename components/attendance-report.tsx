"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Download } from "lucide-react";
import { Modal } from "./workspace-ui";
import type { Event, Instance, User } from "../lib/types";

type AttendanceReportProps = {
  event: Event;
  users: User[];
  onClose: () => void;
};

function instanceLabel(instance: Instance) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(instance.date));
}

function safeName(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function worksheetName(value: string) {
  const cleaned = value.replace(/[\\/?*:[\]]/g, " ").trim();
  return (cleaned || "Attendance").slice(0, 31);
}

export function AttendanceReport({
  event,
  users,
  onClose,
}: AttendanceReportProps) {
  const instances = useMemo(
    () =>
      [...event.instances].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      ),
    [event.instances],
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  function toggleInstance(instanceId: string) {
    setSelectedIds((current) =>
      current.includes(instanceId)
        ? current.filter((id) => id !== instanceId)
        : [...current, instanceId],
    );
  }

  async function exportReport() {
    const selectedInstances = instances.filter((instance) =>
      selectedIds.includes(instance._id),
    );

    if (selectedInstances.length === 0) return;

    setExporting(true);
    setError("");

    try {
      const XLSX = await import("xlsx");
      const rosterIds = new Set(
        selectedInstances.flatMap((instance) => [
          ...instance.registeredUserIds,
          ...instance.attendanceUserIds,
        ]),
      );
      const roster = users.filter((user) => rosterIds.has(user._id));
      const rows = [
        ["Name", ...selectedInstances.map(instanceLabel)],
        ...roster.map((user) => [
          user.name,
          ...selectedInstances.map((instance) =>
            instance.attendanceUserIds.includes(user._id)
              ? "☑ TRUE"
              : "☐ FALSE",
          ),
        ]),
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      worksheet["!cols"] = [
        { wch: Math.max(18, ...roster.map((user) => user.name.length + 2)) },
        ...selectedInstances.map(() => ({ wch: 24 })),
      ];

      if (worksheet["!ref"]) {
        worksheet["!autofilter"] = { ref: worksheet["!ref"] };
      }

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        worksheetName(event.name),
      );

      const slug = safeName(event.name) || "event";
      const today = new Date().toISOString().slice(0, 10);
      XLSX.writeFileXLSX(workbook, `attendance-${slug}-${today}.xlsx`);
      onClose();
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "Could not generate the report.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <Modal title="Attendance report" onClose={onClose}>
      <div className="attendance-report">
        <div className="modal-context">
          <CalendarDays size={16} />
          <span>{event.name}</span>
        </div>

        <p className="picker-hint">
          Select one or more dates to include.
        </p>

        {instances.length > 0 ? (
          <div className="report-instance-list">
            {instances.map((instance) => (
              <label className="report-instance" key={instance._id}>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(instance._id)}
                  onChange={() => toggleInstance(instance._id)}
                />
                <span>{instanceLabel(instance)}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="picker-empty">This event has no dates yet.</div>
        )}

        {error && <p className="report-error">{error}</p>}

        <div className="form-actions">
          <button className="button button-muted" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button button-dark"
            disabled={exporting || selectedIds.length === 0}
            onClick={() => void exportReport()}
          >
            <Download size={15} />
            {exporting ? "Creating…" : "Download Excel"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
