import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const pending = await prisma.pendingApproval.update({
      where: { email },
      data: { status: "REJECTED" },
    });

    // Try to get the user's full name from the User table
    let fullName = email.split("@")[0];
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (user && user.firstName) {
        fullName = `${user.firstName} ${user.lastName || ""}`.trim();
      }
    } catch (e) {
      console.error("Failed to fetch user name:", e);
    }

    // Fetch Branding from pending.domain
    let branding = undefined;
    if (pending.domain && pending.domain !== "propnexai.com") {
      try {
        const domainRecord = await prisma.whiteLabelDomain.findFirst({
          where: { domain: pending.domain, status: "ACTIVE" }
        });
        if (domainRecord) {
          branding = {
            companyName: domainRecord.companyName,
            supportEmail: domainRecord.supportEmail,
            supportPhone: domainRecord.supportPhone,
            domain: domainRecord.domain
          };
        }
      } catch (e) {}
    }

    // Trigger webhook for rejection
    try {
      const webhookUrl =
        process.env.GOOGLE_APPS_SCRIPT_URL ||
        process.env.GOOGLE_SCRIPT_WEBHOOK_URL ||
        process.env.APPS_SCRIPT_WEBHOOK_URL ||
        "";
      if (webhookUrl) fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "user_rejected",
          name: fullName,
          email: email,
          branding: branding
        }),
      }).catch(err => console.error("Failed to trigger rejection webhook:", err));
    } catch (e) {}

    return NextResponse.json({ success: true, pending });
  } catch (error: any) {
    console.error("Error declining pending approval:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
