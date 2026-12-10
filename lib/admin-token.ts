import { timingSafeEqual } from "crypto"
import { NextResponse } from "next/server"

// Question writes need the x-admin-token header to match ADMIN_TOKEN. With no ADMIN_TOKEN set they stay closed.
export function isAdminRequest(request: Request): boolean {
  const expected = process.env.ADMIN_TOKEN
  if (!expected) return false
  const given = Buffer.from(request.headers.get("x-admin-token") ?? "")
  const want = Buffer.from(expected)
  return given.length === want.length && timingSafeEqual(given, want)
}

export const forbidden = () => NextResponse.json({ error: "Acesso negado" }, { status: 403 })
