import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { password } = await req.json();
    const envPass = process.env.ADMIN_PASSWORD || process.env.NEXT_PUBLIC_ADMIN_PASSWORD;

    if (!envPass) {
      return NextResponse.json({ error: "Server admin password is not configured in .env" }, { status: 500 });
    }

    if (!password) {
      return NextResponse.json({ error: "Password is required" }, { status: 400 });
    }

    const input = String(password).trim();
    const target = String(envPass).trim();

    if (input === target || input.toLowerCase() === target.toLowerCase()) {
      return NextResponse.json({ success: true, valid: true });
    }

    return NextResponse.json({ error: "Incorrect administrator password" }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
