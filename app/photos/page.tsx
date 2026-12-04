import { PhotosView } from "@/components/photos/photos-view"
import { isPhotosUnlocked } from "@/lib/photos-access"

function getGalleryUrl(value: string | undefined) {
  if (!value) return null

  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null
  } catch {
    return null
  }
}

export default async function PhotosPage() {
  const unlocked = await isPhotosUnlocked()

  const links = unlocked
    ? {
        ceremony: getGalleryUrl(process.env.NEXT_PUBLIC_GALLERY_CEREMONY_URL),
        paparazzi: getGalleryUrl(process.env.NEXT_PUBLIC_GALLERY_PAPARAZZI_URL),
      }
    : null

  return <PhotosView unlocked={unlocked} links={links} />
}
