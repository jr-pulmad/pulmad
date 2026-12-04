"use server"

import { cookies } from "next/headers"
import { PHOTOS_ACCESS_COOKIE, createPhotosAccessToken, passwordMatches } from "@/lib/photos-access"

export type UnlockPhotosState = {
  error: "wrong" | "unavailable" | null
  unlocked: boolean
}

export async function unlockPhotos(_state: UnlockPhotosState, formData: FormData): Promise<UnlockPhotosState> {
  const expected = process.env.PHOTOS_PASSWORD
  if (!expected) return { error: "unavailable", unlocked: false }

  const candidate = formData.get("code")
  if (typeof candidate !== "string" || !passwordMatches(candidate, expected)) {
    return { error: "wrong", unlocked: false }
  }

  const store = await cookies()
  store.set(PHOTOS_ACCESS_COOKIE, createPhotosAccessToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  })

  return { error: null, unlocked: true }
}
