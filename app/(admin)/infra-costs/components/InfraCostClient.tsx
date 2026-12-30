"use client";

import { useState } from "react";
import { format, addMonths } from "date-fns";
import { Plus, Trash2, Edit2, Calendar, Loader2, Bell, Check, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NotificationModal } from "./NotificationModal";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Compute next start/end dates based on recurrence type */
function getNextDates(item: any): { nextStart: Date; nextEnd: Date } | null {
  if (item.recurrenceType === "ONCE") return null;
  const parts = item.recurrenceType.split("_");
  const interval = parseInt(parts[1]) || 1;
  const nextStart = addMonths(new Date(item.startDate), interval);
  const nextEnd = addMonths(new Date(item.endDate), interval);
  return { nextStart, nextEnd };
}

/** Group notifications by companyId so multiple entries for the same user sit together */
function groupByCompany(data: any[]): { key: string; companyName: string; email: string; items: any[] }[] {
  const map = new Map<string, { companyName: string; email: string; items: any[] }>();
  for (const item of data) {
    const key = item.companyId || item.email || "unknown";
    if (!map.has(key)) {
      map.set(key, { companyName: item.companyName || "Unknown", email: item.email || "", items: [] });
    }
    map.get(key)!.items.push(item);
  }
  return Array.from(map.entries()).map(([key, val]) => ({ key, ...val }));
}

export function InfraCostClient({ initialData }: { initialData: any[] }) {
  const [data, setData] = useState(initialData);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [skippingId, setSkippingId] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/infra-costs/${itemToDelete}`, { method: "DELETE" });
      if (res.ok) {
        setData(data.filter((d) => d.id !== itemToDelete));
        setItemToDelete(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSkip = async (id: string) => {
    setSkippingId(id);
    try {
      const res = await fetch(`/api/infra-costs/${id}/skip`, { method: "POST" });
      if (res.ok) {
        const updated = await res.json();
        setData(data.map((d) => (d.id === id ? updated : d)));
        setToastMessage({ type: "success", text: "Payment confirmed! Shifted to next schedule." });
      } else {
        setToastMessage({ type: "error", text: "Failed to confirm payment." });
      }
    } catch (err) {
      console.error(err);
      setToastMessage({ type: "error", text: "Error confirming payment." });
    } finally {
      setSkippingId(null);
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  const handleDone = (id: string) => handleSkip(id);

  const handleRemind = async (id: string, email: string) => {
    setRemindingId(id);
    try {
      const res = await fetch(`/api/infra-costs/${id}/remind`, { method: "POST" });
      const resJson = await res.json();
      if (res.ok) {
        setToastMessage({ type: "success", text: `Payment reminder email sent to ${email}!` });
      } else {
        setToastMessage({ type: "error", text: resJson.error || "Failed to send reminder email." });
      }
    } catch (err) {
      console.error(err);
      setToastMessage({ type: "error", text: "Failed to send reminder email." });
    } finally {
      setRemindingId(null);
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleOpenNew = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const groups = groupByCompany(data);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleOpenNew} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Notification
        </Button>
      </div>

      {toastMessage && (
        <div
          className={`p-3 rounded-lg text-sm font-medium border flex items-center justify-between transition-all ${
            toastMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-destructive/10 border-destructive/30 text-destructive"
          }`}
        >
          <span>{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-muted-foreground hover:text-foreground text-xs ml-4 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <Card className="border border-border/40">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-muted/20 border-b border-border/40">
            <tr>
              <th className="px-4 py-3 font-medium w-[22%]">Target</th>
              <th className="px-4 py-3 font-medium w-[26%]">Date Range</th>
              <th className="px-4 py-3 font-medium">Message</th>
              <th className="px-4 py-3 font-medium text-right min-w-[280px]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No infrastructure cost notifications found.
                </td>
              </tr>
            )}

            {groups.map((group) => {
              const isMultiple = group.items.length > 1;
              return (
                <>
                  {/* ── Company group header row (only when 2+ notifications) ── */}
                  {isMultiple && (
                    <tr key={`group-${group.key}`} className="bg-muted/30 border-t border-border/60">
                      <td colSpan={4} className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <Bell className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="text-xs font-semibold text-foreground">{group.companyName}</span>
                          <span className="text-xs text-muted-foreground">{group.email}</span>
                          <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary/10 text-primary border border-primary/20">
                            {group.items.length} notifications
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}

                  {/* ── Individual notification rows ── */}
                  {group.items.map((item, idx) => {
                    const isCompleted = item.pausedUntil && new Date(item.pausedUntil) > new Date();
                    const nextDates = getNextDates(item);
                    const isLast = idx === group.items.length - 1;

                    const tooltipLines: string[] = item.recurrenceType === "ONCE"
                      ? ["One-time notification", "Confirm payment complete to finish schedule"]
                      : nextDates
                      ? [
                          "Shift to next cycle:",
                          `From: ${format(nextDates.nextStart, "MMM d, yyyy h:mm a")}`,
                          `To:     ${format(nextDates.nextEnd, "MMM d, yyyy h:mm a")}`,
                        ]
                      : ["Move to next occurrence"];

                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-muted/10 transition-colors ${
                          isMultiple
                            ? `border-l-2 border-primary/30 ${isLast ? "border-b border-border/40" : "border-b border-border/20"}`
                            : "border-t border-border/40"
                        }`}
                      >
                        {/* Target — indent sub-rows, show full info only in single-user rows */}
                        <td className={`py-3 ${isMultiple ? "pl-8 pr-4" : "px-4"}`}>
                          {!isMultiple ? (
                            <>
                              <div className="font-medium text-foreground truncate">{item.companyName || "N/A"}</div>
                              {item.subCompanyName && (
                                <div className="text-xs text-muted-foreground truncate">{item.subCompanyName}</div>
                              )}
                              <div className="text-xs text-primary/70 truncate">{item.email}</div>
                            </>
                          ) : (
                            // For grouped rows: show a small index badge + sub-company if any
                            <div className="flex items-center gap-2">
                              <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-muted text-[10px] font-bold text-muted-foreground border border-border/60">
                                {idx + 1}
                              </span>
                              {item.subCompanyName ? (
                                <span className="text-xs text-muted-foreground truncate">{item.subCompanyName}</span>
                              ) : (
                                <span className="text-xs text-muted-foreground italic">Notification #{idx + 1}</span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Date Range */}
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-1.5 font-medium text-foreground">
                              <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-xs">{format(new Date(item.startDate), "MMM d, yyyy h:mm a")}</span>
                            </div>
                            <div className="flex items-center ml-5">
                              <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-500 uppercase tracking-wide">
                                {item.recurrenceType.replace(/_/g, " ")}
                              </div>
                            </div>
                            <div className="text-xs text-muted-foreground ml-5">
                              to {format(new Date(item.endDate), "MMM d, yyyy h:mm a")}
                            </div>
                          </div>
                        </td>

                        {/* Message */}
                        <td className="px-4 py-3">
                          <div className="relative group inline-flex cursor-help">
                            <div className="truncate text-sm max-w-[200px]">
                              {item.message || "No message provided."}
                            </div>
                            
                            {item.message && (
                              <div className="pointer-events-none absolute bottom-full left-0 mb-2 w-max max-w-xs z-[9999] opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                <div className="absolute top-full left-4 border-[5px] border-transparent border-t-zinc-800" />
                                <div className="rounded-md px-3 py-2.5 text-xs font-medium leading-relaxed shadow-xl bg-zinc-800 text-zinc-100 border border-zinc-700 break-words whitespace-normal">
                                  {item.message}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {isCompleted ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                <Check className="mr-1 h-3.5 w-3.5" />
                                Completed
                              </span>
                            ) : (
                              <>
                                {/* Payment Done Button */}
                                <div className="relative group inline-flex">
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleDone(item.id)}
                                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition-all"
                                    disabled={skippingId === item.id}
                                  >
                                    {skippingId === item.id && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                                    <Check className="mr-1 h-3.5 w-3.5" />
                                    Payment Done
                                  </Button>

                                  <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-[9999] opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-zinc-700" />
                                    <div className="rounded-md px-2.5 py-2 text-[11px] font-medium leading-snug shadow-xl whitespace-nowrap bg-zinc-800 text-zinc-100 border border-zinc-600">
                                      {tooltipLines.map((line, i) => (
                                        <div key={i} className={i === 0 ? "font-semibold" : "opacity-80 mt-0.5"}>
                                          {line}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                {/* Payment Not Done Button */}
                                <div className="relative group inline-flex">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleRemind(item.id, item.email)}
                                    className="text-xs border-amber-500/50 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 font-medium transition-all"
                                    disabled={remindingId === item.id}
                                    title="Click to send payment reminder email now"
                                  >
                                    {remindingId === item.id && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                                    <BellRing className="mr-1 h-3.5 w-3.5" />
                                    Payment Not Done
                                  </Button>

                                  <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-[9999] opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-zinc-700" />
                                    <div className="rounded-md px-2.5 py-2 text-[11px] font-medium leading-snug shadow-xl whitespace-nowrap bg-zinc-800 text-zinc-100 border border-zinc-600">
                                      User has not paid yet. Click to send reminder email again.
                                    </div>
                                  </div>
                                </div>
                              </>
                            )}

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(item)}
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              title="Edit Notification"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setItemToDelete(item.id)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              title="Delete Notification"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </>
              );
            })}
          </tbody>
        </table>
      </Card>

      <NotificationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingItem={editingItem}
        onSaved={(newItem: any) => {
          if (editingItem) {
            setData(data.map((d) => (d.id === newItem.id ? newItem : d)));
          } else {
            setData([newItem, ...data]);
          }
          setModalOpen(false);
        }}
      />

      <Dialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Notification</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete this notification? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setItemToDelete(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
