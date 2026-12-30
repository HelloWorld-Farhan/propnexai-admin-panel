"use client";

import { Button } from "@/components/ui/button";
import { Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

export default function CopyFormLinkButton() {
  return (
    <button
      onClick={() => {
        const base = (process.env.NEXT_PUBLIC_MAIN_WEBSITE_URL || window.location.origin).replace(/\/$/, "");
        navigator.clipboard.writeText(`${base}/white-label/setup`);
        toast.success("White-label setup form link copied!");
      }}
      className="text-xs text-muted-foreground hover:text-white flex items-center gap-1 transition-colors"
    >
      <LinkIcon className="h-3 w-3" /> Copy Form Link
    </button>
  );
}
