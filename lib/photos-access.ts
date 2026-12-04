import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

export const PHOTOS_ACCESS_COOKIE = "photos_access"

const PHOTOS_ACCESS_MESSAGE = "photos-access-v1"

export function createPhotosAccessToken(password: string) {
  return createHmac("sha256", password).update(PHOTOS_ACCESS_MESSAGE).digest("hex")
}

export function passwordMatches(candidate: string, expected: string) {
  const candidateBuffer = Buffer.from(candidate)
  const expectedBuffer = Buffer.from(expected)
  return candidateBuffer.length === expectedBuffer.length && timingSafeEqual(candidateBuffer, expectedBuffer)
}

export async function isPhotosUnlocked() {
  const expected = process.env.PHOTOS_PASSWORD
  if (!expected) return false

  const store = await cookies()
  const token = store.get(PHOTOS_ACCESS_COOKIE)?.value
  if (!token) return false

  return passwordMatches(token, createPhotosAccessToken(expected))
}
