import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import {
  getAssetMimeType,
  getTopicAssetPath,
  topicRequiresAuthForAssets,
} from "@/lib/content-assets";
import { isAuthenticated } from "@/lib/session";

export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ topic: string; path: string[] }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { topic, path: segments } = await params;
  const assetPath = `assets/${segments.join("/")}`;
  const filePath = getTopicAssetPath(topic, assetPath);

  if (!filePath) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (topicRequiresAuthForAssets(topic) && !(await isAuthenticated())) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": getAssetMimeType(filePath),
      "Cache-Control": topicRequiresAuthForAssets(topic)
        ? "private, no-store"
        : "public, max-age=31536000, immutable",
    },
  });
}
