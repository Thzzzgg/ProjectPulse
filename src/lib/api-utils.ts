import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(status: number, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export async function parseJsonBody<T>(
  request: Request,
  schema: { parse: (data: unknown) => T }
): Promise<{ data: T } | { error: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { error: jsonError(400, "請求內容必須是有效的 JSON") };
  }

  try {
    return { data: schema.parse(body) };
  } catch (err) {
    if (err instanceof ZodError) {
      return { error: jsonError(400, "驗證失敗", { issues: err.issues }) };
    }
    throw err;
  }
}
