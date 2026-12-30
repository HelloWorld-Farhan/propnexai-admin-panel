import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const forms = await prisma.formSubmission.findMany({
      orderBy: { createdAt: "desc" },
    });

    // Normalize and auto-heal any consultation submissions
    const normalizedForms = forms.map((f) => {
      const isEngineer =
        f.formType === "ENGINEER" ||
        f.formType === "ENGINEERING_CONSULTATION" ||
        f.volume?.includes("Month") ||
        f.volume === "Exploring & R&D";
      if (isEngineer && f.formType !== "ENGINEER") {
        return { ...f, formType: "ENGINEER" };
      }
      return f;
    });

    return NextResponse.json({ success: true, forms: normalizedForms });
  } catch (error) {
    console.error("Failed to fetch form submissions", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch form submissions" },
      { status: 500 }
    );
  }
}
