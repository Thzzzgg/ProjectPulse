import { NextResponse } from "next/server";
import { z } from "zod";
import { geocodeAddress } from "@/lib/geocoding";
import { jsonError, parseJsonBody } from "@/lib/api-utils";

const geocodeRequestSchema = z.object({
  address: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, geocodeRequestSchema);
  if ("error" in parsed) return parsed.error;

  try {
    const result = await geocodeAddress(parsed.data.address);
    if (!result) {
      return jsonError(404, "找不到符合的地址，請確認地址是否正確或改用手動輸入經緯度");
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("Geocoding failed", err);
    return jsonError(502, "地址轉座標服務暫時無法使用，請稍後再試或改用手動輸入經緯度");
  }
}
