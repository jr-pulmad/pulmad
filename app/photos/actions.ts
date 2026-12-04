"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { PHOTOS_ACCESS_COOKIE, createPhotosAccessToken, passwordMatches } from "@/lib/photos-access"

export type UnlockPhotosState = {
  error: "wrong" | "unavailable" | null
}

export async function unlockPhotos(_state: UnlockPhotosState, formData: FormData): Promise<UnlockPhotosState> {
  const expected = process.env.PHOTOS_PASSWORD
  if (!expected) return { error: "unavailable" }

  const candidate = formData.get("code")
  if (typeof candidate !== "string" || !passwordMatches(candidate, expected)) {
    return { error: "wrong" }
  }

  const store = await cookies()
  store.set(PHOTOS_ACCESS_COOKIE, createPhotosAccessToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  })

  redirect("/photos")
}
