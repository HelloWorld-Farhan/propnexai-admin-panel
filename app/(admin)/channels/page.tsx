"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Trash2, Loader2, Info, Copy, Check } from "lucide-react";
import { toast } from "sonner";

type FormSubmission = {
  id: string;
  formType: string;
  name: string;
  email: string;
  phone: string;
  company?: string | null;
  industry?: string | null;
  clients?: string | null;
  volume?: string | null;
  createdAt: string;
};

export default function FormsPage() {
  const [forms, setForms] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<FormSubmission | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewTarget, setViewTarget] = useState<FormSubmission | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchForms = useCallback(async () => {
    try {
      const res = await fetch("/api/form-submissions");
      const data = await res.json();
      if (data.success) {
        setForms(data.forms);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchForms();
    // Poll for new form submissions every 8 seconds to show them in real-time
    const intervalId = setInterval(() => {
      fetchForms();
    }, 8000);
    
    return () => clearInterval(intervalId);
  }, [fetchForms]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/form-submissions/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      setForms((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      toast.success("Form submission deleted.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error("Failed to delete form submission.");
    } finally {
      setDeleting(false);
    }
  }

  // Precise classification helper for Form Submission types
  const getSubmissionCategory = (f: FormSubmission): "DEMO_CALL" | "ENGINEER" | "PARTNER_APP" => {
    const typeUpper = (f.formType || "").toUpperCase();
    if (typeUpper === "DEMO_CALL" || typeUpper === "DEMO") {
      return "DEMO_CALL";
    }
    if (
      typeUpper === "ENGINEER" ||
      typeUpper === "ENGINEERING_CONSULTATION" ||
      typeUpper === "ENGINEERING" ||
      f.volume?.includes("Month") ||
      f.volume === "Exploring & R&D"
    ) {
      return "ENGINEER";
    }
    return "PARTNER_APP";
  };

  return (
    <>
      <div className="space-y-4">
        {/* Compact Page Intro */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Form Info</h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              Submissions across Demo Calls, Partner Applications, and Engineering Consultations.
            </p>
          </div>
        </div>

        <div className="rounded-md border bg-card overflow-hidden">
          <Table className="w-full text-xs">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[100px]">Type</TableHead>
                <TableHead className="w-[130px]">Date &amp; Time</TableHead>
                <TableHead className="w-[120px]">Name</TableHead>
                <TableHead className="w-[180px]">Email</TableHead>
                <TableHead className="w-[110px]">Phone</TableHead>
                <TableHead className="w-[130px]">Company</TableHead>
                <TableHead>Additional Info</TableHead>
                <TableHead className="w-[65px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : forms.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No form submissions yet.
                  </TableCell>
                </TableRow>
              ) : (
                forms.map((f) => {
                  const category = getSubmissionCategory(f);
                  return (
                    <TableRow key={f.id} className="hover:bg-muted/40 transition-colors">
                      {/* TYPE TAG */}
                      <TableCell>
                        {category === "DEMO_CALL" ? (
                          <Badge variant="secondary" className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 whitespace-nowrap text-[11px] px-2 py-0.5 font-medium">
                            Demo Call
                          </Badge>
                        ) : category === "ENGINEER" ? (
                          <Badge variant="secondary" className="bg-amber-500/10 text-amber-400 border border-amber-500/30 whitespace-nowrap text-[11px] px-2 py-0.5 font-medium">
                            Engineer
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-violet-500/10 text-violet-400 border border-violet-500/20 whitespace-nowrap text-[11px] px-2 py-0.5 font-medium">
                            Partner App
                          </Badge>
                        )}
                      </TableCell>

                      {/* DATE & TIME */}
                      <TableCell className="whitespace-nowrap text-muted-foreground text-xs">
                        {new Date(f.createdAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </TableCell>

                      {/* NAME */}
                      <TableCell className="max-w-[120px]">
                        <span
                          className="block truncate font-medium text-foreground text-xs cursor-pointer hover:underline"
                          title={`Name: ${f.name} (Click to view full details)`}
                          onClick={() => setViewTarget(f)}
                        >
                          {f.name}
                        </span>
                      </TableCell>

                      {/* EMAIL */}
                      <TableCell className="max-w-[180px]">
                        <span
                          className="block truncate text-xs text-muted-foreground cursor-pointer hover:underline"
                          title={`Email: ${f.email} (Click to view full details)`}
                          onClick={() => setViewTarget(f)}
                        >
                          {f.email}
                        </span>
                      </TableCell>

                      {/* PHONE */}
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {f.phone}
                      </TableCell>

                      {/* COMPANY */}
                      <TableCell className="max-w-[130px]">
                        <span
                          className="block truncate text-xs font-medium text-foreground/90 cursor-pointer hover:underline"
                          title={`Company: ${f.company || "—"} (Click to view full details)`}
                          onClick={() => setViewTarget(f)}
                        >
                          {f.company || "—"}
                        </span>
                      </TableCell>

                      {/* ADDITIONAL INFO */}
                      <TableCell className="max-w-[240px]">
                        {category === "DEMO_CALL" ? (
                          <span
                            className="truncate block text-xs text-muted-foreground cursor-pointer hover:underline"
                            title={`Industry: ${f.industry || "—"} (Click to view details)`}
                            onClick={() => setViewTarget(f)}
                          >
                            Industry: <strong className="text-foreground">{f.industry || "—"}</strong>
                          </span>
                        ) : category === "ENGINEER" ? (
                          <div className="flex flex-col space-y-0.5 text-xs">
                            {f.industry && (
                              <span className="block truncate text-muted-foreground" title={f.industry}>
                                Industry: <strong className="text-foreground">{f.industry}</strong>
                              </span>
                            )}
                            {f.clients && (
                              <span
                                className="block truncate text-foreground/85 cursor-pointer hover:underline"
                                title={`Project Requirement:\n${f.clients}\n(Click to view full details)`}
                                onClick={() => setViewTarget(f)}
                              >
                                Req: {f.clients}
                              </span>
                            )}
                            {f.volume && (
                              <span className="block truncate text-amber-500 font-medium">
                                Timeline: {f.volume}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col space-y-0.5 text-xs text-muted-foreground">
                            <span
                              className="block truncate cursor-pointer hover:underline"
                              title={`Clients: ${f.clients || "—"}\nVolume: ${f.volume || "—"}`}
                              onClick={() => setViewTarget(f)}
                            >
                              Clients: {f.clients || "—"}
                            </span>
                            <span className="block truncate" title={f.volume || "—"}>
                              Volume: {f.volume || "—"}
                            </span>
                          </div>
                        )}
                      </TableCell>

                      {/* SINGLE INFO ACTION BUTTON ON THE RIGHT + DELETE */}
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
                            onClick={() => setViewTarget(f)}
                            title="View full submission details"
                          >
                            <Info className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                            onClick={() => setDeleteTarget(f)}
                            title="Delete submission"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* View Full Submission Details Dialog — Wide Horizontal Layout */}
      <Dialog open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <DialogContent className="max-w-5xl md:max-w-6xl w-[96vw] max-h-[92vh] bg-zinc-950 border border-zinc-800 text-zinc-100 shadow-[0_0_80px_rgba(0,0,0,0.95)] p-6 sm:p-7 rounded-2xl flex flex-col overflow-hidden [color-scheme:dark]">
          <DialogHeader className="border-b border-zinc-800/80 pb-4 shrink-0">
            <div className="flex items-center justify-between pr-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  <Info className="size-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-bold text-zinc-100 tracking-tight">
                    Submission Details
                  </DialogTitle>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Received on{" "}
                    {viewTarget &&
                      new Date(viewTarget.createdAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                  </p>
                </div>
              </div>

              {viewTarget && (
                <div>
                  {getSubmissionCategory(viewTarget) === "DEMO_CALL" ? (
                    <Badge variant="secondary" className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-xs px-3 py-1 font-medium">
                      Demo Call
                    </Badge>
                  ) : getSubmissionCategory(viewTarget) === "ENGINEER" ? (
                    <Badge variant="secondary" className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs px-3 py-1 font-medium">
                      Engineer Consultation
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-violet-500/10 text-violet-400 border border-violet-500/30 text-xs px-3 py-1 font-medium">
                      Partner App
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </DialogHeader>

          {viewTarget && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-4 flex-1 min-h-0 overflow-y-auto [scrollbar-color:#3f3f46_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-zinc-700 [&::-webkit-scrollbar-track]:bg-transparent">
              {/* Left Pane (5 cols on md, 4 cols on lg): Applicant Profile & Scope */}
              <div className="md:col-span-5 lg:col-span-4 space-y-3.5 shrink-0">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 text-xs">
                  <div>
                    <span className="text-zinc-500 block text-[11px] uppercase tracking-wider font-semibold">Full Name</span>
                    <span className="font-semibold text-zinc-100 text-sm block mt-0.5">{viewTarget.name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px] uppercase tracking-wider font-semibold">Company / Practice</span>
                    <span className="font-medium text-zinc-200 text-xs block mt-0.5">{viewTarget.company || "—"}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px] uppercase tracking-wider font-semibold">Work Email</span>
                    <a href={`mailto:${viewTarget.email}`} className="font-medium text-cyan-400 hover:underline text-xs block truncate mt-0.5" title={viewTarget.email}>
                      {viewTarget.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px] uppercase tracking-wider font-semibold">Phone / WhatsApp</span>
                    <a href={`tel:${viewTarget.phone}`} className="font-medium text-cyan-400 hover:underline text-xs block mt-0.5">
                      {viewTarget.phone}
                    </a>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 text-xs">
                  <div>
                    <span className="text-zinc-500 block text-[11px] uppercase tracking-wider font-semibold">Industry / Domain</span>
                    <span className="font-medium text-zinc-200 block mt-0.5">{viewTarget.industry || "—"}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[11px] uppercase tracking-wider font-semibold">
                      {getSubmissionCategory(viewTarget) === "ENGINEER" ? "Target Timeline" : "Expected Volume"}
                    </span>
                    <span className="font-semibold text-amber-400 block mt-0.5">{viewTarget.volume || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Right Pane (7 cols on md, 8 cols on lg): Full Project Requirement / Specifications with NO horizontal scroll */}
              <div className="md:col-span-7 lg:col-span-8 flex flex-col space-y-2.5 min-w-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">
                    {getSubmissionCategory(viewTarget) === "ENGINEER" ? "Project Specifications & Requirements" : "Clients & Requirement Details"}
                  </span>
                  {viewTarget.clients && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1.5 px-2.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 border border-zinc-800"
                      onClick={() => {
                        navigator.clipboard.writeText(viewTarget.clients || "");
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                        toast.success("Requirement copied to clipboard");
                      }}
                    >
                      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                      <span>{copied ? "Copied" : "Copy Text"}</span>
                    </Button>
                  )}
                </div>

                <div className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5 text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap break-words break-all [overflow-wrap:anywhere] overflow-x-hidden overflow-y-auto selection:bg-cyan-500/30 min-h-[260px] max-h-[62vh] [scrollbar-color:#3f3f46_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-zinc-700 [&::-webkit-scrollbar-track]:bg-transparent">
                  {viewTarget.clients || <span className="text-zinc-500 italic">No specific requirements provided.</span>}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="border-t border-zinc-800/80 pt-4 mt-3 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewTarget(null)}
              className="border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white text-xs px-5"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100 shadow-[0_0_60px_rgba(0,0,0,0.9)] [color-scheme:dark]">
          <DialogHeader>
            <DialogTitle className="text-zinc-100">Delete Form Submission</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Are you sure you want to permanently delete the{" "}
              <strong className="text-zinc-200">
                {deleteTarget && getSubmissionCategory(deleteTarget) === "DEMO_CALL"
                  ? "Demo Call"
                  : deleteTarget && getSubmissionCategory(deleteTarget) === "ENGINEER"
                  ? "Engineer Consultation"
                  : "Partner App"}
              </strong>{" "}
              submission from <strong className="text-zinc-200">{deleteTarget?.name}</strong> ({deleteTarget?.email})?
              <br />
              <span className="text-red-400 font-medium mt-1 block">This action cannot be undone.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
