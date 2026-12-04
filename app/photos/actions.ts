"use server"

import { cookies, headers } from "next/headers"
import { PHOTOS_ACCESS_COOKIE, createPhotosAccessToken, passwordMatches } from "@/lib/photos-access"

export type UnlockPhotosState = {
  error: "wrong" | "tooMany" | "unavailable" | null
  unlocked: boolean
  attempt: number
}

const MAX_FAILURES = 10
const FAILURE_WINDOW_MS = 60 * 60 * 1000
// shortcut: per-server-instance memory, resets on cold starts and isn't shared between Vercel instances; move to Redis/KV if guessing ever becomes a real problem
const failuresByIp = new Map<string, number[]>()

export async function unlockPhotos(state: UnlockPhotosState, formData: FormData): Promise<UnlockPhotosState> {
  const attempt = state.attempt + 1
  const expected = process.env.PHOTOS_PASSWORD
  if (!expected) return { error: "unavailable", unlocked: false, attempt }

  // Vercel sets x-forwarded-for at its edge, so clients can't spoof it
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown"
  const now = Date.now()
  const failures = (failuresByIp.get(ip) ?? []).filter((time) => now - time < FAILURE_WINDOW_MS)
  if (failures.length >= MAX_FAILURES) return { error: "tooMany", unlocked: false, attempt }

  const candidate = formData.get("code")
  if (typeof candidate !== "string" || !passwordMatches(candidate.toUpperCase(), expected.toUpperCase())) {
    failuresByIp.set(ip, [...failures, now])
    return { error: "wrong", unlocked: false, attempt }
  }

  const store = await cookies()
  store.set(PHOTOS_ACCESS_COOKIE, createPhotosAccessToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  })

  return { error: null, unlocked: true, attempt }
}
