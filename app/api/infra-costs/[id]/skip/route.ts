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

    const completedStart = new Date(notification.startDate);
    const completedEnd = new Date(notification.endDate);

    let newStart: Date | null = null;
    let newEnd: Date | null = null;
    let updatedNotification: any;

    if (notification.recurrenceType === "ONCE") {
      // Mark as completed by setting pausedUntil to far future
      const farFuture = new Date();
      farFuture.setFullYear(farFuture.getFullYear() + 10);
      updatedNotification = await prisma.infraCostNotification.update({
        where: { id },
        data: { pausedUntil: farFuture },
      });
    } else {
      // Recurring: Shift start and end dates forward by the interval months
      const parts = notification.recurrenceType.split("_");
      const interval = parseInt(parts[1]) || 1;

      newStart = new Date(notification.startDate);
      newStart.setMonth(newStart.getMonth() + interval);

      newEnd = new Date(notification.endDate);
      newEnd.setMonth(newEnd.getMonth() + interval);

      updatedNotification = await prisma.infraCostNotification.update({
        where: { id },
        data: {
          startDate: newStart,
          endDate: newEnd,
          pausedUntil: null,
        },
      });
    }

    // Log system event
    if (notification.companyId) {
      await prisma.systemEvent.create({
        data: {
          companyId: notification.companyId,
          type: "NOTIFICATION_EDITED",
          title: "Payment Cycle Completed & Shifted",
          message: `Admin marked ${notification.companyName || 'Company'} payment complete. ${notification.recurrenceType === "ONCE" ? "Marked as completed." : "Shifted to next cycle."}`,
        },
      }).catch(console.error);
    }

    // Fire payment-completed email to user and admin
    if (notification.email) {
      await sendEmail({
        type: "infra_cost_payment_completed",
        companyName: notification.companyName || "",
        email: notification.email,
        name: notification.companyName || "",
        startDate: completedStart.toISOString(),
        endDate: completedEnd.toISOString(),
        message: notification.message || "",
        nextStartDate: newStart ? newStart.toISOString() : "",
      });
    }

    return NextResponse.json(updatedNotification);
  } catch (error) {
    console.error("POST /api/infra-costs/[id]/skip Error:", error);
    return NextResponse.json({ error: "Failed to skip notification" }, { status: 500 });
  }
}
