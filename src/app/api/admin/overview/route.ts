import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listAdminDashboardData } from "@/lib/events";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const data = await listAdminDashboardData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
