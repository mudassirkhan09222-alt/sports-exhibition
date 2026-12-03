import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB per image

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const collectedFiles: File[] = [];

    for (const entry of formData.getAll("files")) {
      if (entry instanceof File && entry.size > 0) {
        collectedFiles.push(entry);
      }
    }
    const singleFile = formData.get("file");
    if (singleFile instanceof File && singleFile.size > 0) {
      collectedFiles.push(singleFile);
    }

    if (collectedFiles.length === 0) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (collectedFiles.length > 8) {
      return NextResponse.json(
        { error: "You can upload up to 8 images per request." },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "events");
    await fs.mkdir(uploadDir, { recursive: true });

    const urls: string[] = [];

    for (const file of collectedFiles) {
      const ext = ALLOWED_TYPES[file.type];
      if (!ext) {
        return NextResponse.json(
          { error: `Unsupported format (${file.name}). Please upload JPG, PNG, WebP, or SVG.` },
          { status: 400 }
        );
      }

      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: `${file.name} exceeds the 4 MB size limit.` },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const filename = `event-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      await fs.writeFile(path.join(uploadDir, filename), buffer);
      urls.push(`/uploads/events/${filename}`);
    }

    return NextResponse.json({ url: urls[0], urls });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload event image(s)." },
      { status: 500 }
    );
  }
}
