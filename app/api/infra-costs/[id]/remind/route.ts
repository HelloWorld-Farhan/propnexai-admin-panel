import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const GAS_URL =
  process.env.GOOGLE_APPS_SCRIPT_URL ||
  process.env.APPS_SCRIPT_WEBHOOK_URL ||
  process.env.GOOGLE_SCRIPT_WEBHOOK_URL ||
  "";

async function sendEmail(payload: Record<string, unknown>) {
  if (!GAS_URL) return;
  try {
    await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    console.error("GAS email error:", e);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const notification = await prisma.infraCostNotification.findUnique({
      where: { id },
    });

    if (!notification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    if (!notification.email) {
      return NextResponse.json({ error: "Notification has no email attached" }, { status: 400 });
    }

    const now = new Date();
    const isPastDue = now >= new Date(notification.endDate);

    const emailPayload = {
      companyName: notification.companyName || "",
      email: notification.email,
      name: notification.companyName || "",
      startDate: notification.startDate.toISOString(),
      endDate: notification.endDate.toISOString(),
      message: notification.message || "",
      isDueToday: isPastDue,
    };

    // Send reminder ONLY to the user (per requirement: admin is not notified on manual button click)
    await sendEmail({
      type: "infra_cost_reminder_user",
      ...emailPayload,
    });

    // Log system event
    if (notification.companyId) {
      await prisma.systemEvent.create({
        data: {
          companyId: notification.companyId,
          type: "NOTIFICATION_CREATED",
          title: "Payment Reminder Re-sent",
          message: `Admin sent payment reminder to ${notification.companyName || 'Company'} (${notification.email}).`,
        },
      }).catch(console.error);
    }

    return NextResponse.json({
      success: true,
      message: `Payment reminder sent to ${notification.email}`,
    });
  } catch (error) {
    console.error("POST /api/infra-costs/[id]/remind Error:", error);
    return NextResponse.json({ error: "Failed to send reminder" }, { status: 500 });
  }
}
