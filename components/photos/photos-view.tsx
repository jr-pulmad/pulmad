"use client"

import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { GalleryCard } from "@/components/photos/gallery-card"
import { PasswordGate } from "@/components/photos/password-gate"
import { VideoCard } from "@/components/photos/video-card"
import { useI18n } from "@/lib/i18n/context"

const paparazziCover = "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/PICT367-Cd9hsaa0c5KVqOjUfy3IA74ITL3OSs.jpg"

type GalleryLinks = {
  ceremony: string | null
  paparazzi: string | null
}

type PhotosViewProps = {
  unlocked: boolean
  links: GalleryLinks | null
}

export function PhotosView({ unlocked, links }: PhotosViewProps) {
  const { t } = useI18n()

  const galleries = [
    {
      title: t.photos.ceremonyAndWeddingParty,
      href: links?.ceremony ?? null,
      cover: "/images/pulmapaev.jpg",
      position: "object-[center_40%]",
      emphasis: "featured" as const,
    },
    {
      title: t.photos.paparazzi,
      href: links?.paparazzi ?? null,
      cover: paparazziCover,
      position: "object-center",
      emphasis: "secondary" as const,
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 pt-24 pb-12">
        <div className="container mx-auto max-w-screen-2xl px-4 sm:px-6">
          <div className="mb-8">
            <h1 className="font-serif text-5xl sm:text-6xl">{t.photos.title}</h1>
            <p className="mt-3 max-w-xl text-muted-foreground">{t.photos.subtitle}</p>
          </div>

          <div className="flex flex-col gap-6 sm:h-[58vh] sm:min-h-[390px] sm:flex-row">
            <section className="relative sm:flex-[2]">
              <div className="flex h-[58vh] min-h-[390px] flex-col gap-3 sm:h-full sm:min-h-0 sm:flex-row">
                {galleries.map((gallery) => (
                  <GalleryCard key={gallery.title} {...gallery} locked={!unlocked} />
                ))}
              </div>
              {!unlocked && <PasswordGate />}
            </section>

            <VideoCard />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
