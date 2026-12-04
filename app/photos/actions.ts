"use server"

import { cookies } from "next/headers"
import { PHOTOS_ACCESS_COOKIE, createPhotosAccessToken, passwordMatches } from "@/lib/photos-access"

export type UnlockPhotosState = {
  error: "wrong" | "unavailable" | null
  unlocked: boolean
  attempt: number
}

export async function unlockPhotos(state: UnlockPhotosState, formData: FormData): Promise<UnlockPhotosState> {
  const attempt = state.attempt + 1
  const expected = process.env.PHOTOS_PASSWORD
  if (!expected) return { error: "unavailable", unlocked: false, attempt }

  const candidate = formData.get("code")
  if (typeof candidate !== "string" || !passwordMatches(candidate.toUpperCase(), expected.toUpperCase())) {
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
