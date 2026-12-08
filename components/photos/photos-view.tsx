"use client"

import { useCallback, useState } from "react"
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
  const { t, language } = useI18n()
  // Unlocking sets a cookie that re-renders this page with unlocked=true; keep the gate until its animation ends
  const [showGate, setShowGate] = useState(!unlocked)
  const hideGate = useCallback(() => setShowGate(false), [])

  const galleries = [
    {
      title: t.photos.ceremonyAndWeddingParty,
      href: links?.ceremony ?? null,
      cover: "/images/pulmapaev-card.jpg",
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
    <div className="min-h-screen flex flex-col bg-background sm:h-dvh fit-screen">
      <Header />
      {/* From tablet up the page fits one screen: the cards take whatever height header, title and footer leave */}
      <main className="flex-1 pt-20 pb-10 sm:flex sm:flex-col sm:pt-24 sm:pb-8 short:pt-20 short:pb-5">
        <div className="container mx-auto px-4 sm:flex sm:flex-1 sm:flex-col sm:px-6">
          <div className="page-enter mb-6 sm:mb-8 short:mb-5">
            {/* Phones: shrink with the screen so the title stays on one line (title width in ems, measured, plus slack) */}
            <h1
              className="whitespace-nowrap font-serif text-[length:min(2.25rem,(100vw_-_2rem)/var(--title-em))] sm:whitespace-normal sm:text-6xl short:text-5xl"
              style={{ "--title-em": language === "en" ? 6.8 : 7.5 } as React.CSSProperties}
            >
              {t.photos.title}
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">{t.photos.subtitle}</p>
          </div>

          <div className="page-enter flex flex-col gap-6 [animation-delay:120ms] sm:max-h-[58vh] sm:min-h-[340px] sm:flex-1 sm:flex-row">
            <section className="relative sm:flex-[2]">
              <div className="flex flex-col gap-3 sm:h-full sm:flex-row">
                {galleries.map((gallery) => (
                  <GalleryCard key={gallery.title} {...gallery} locked={!unlocked} />
                ))}
              </div>
              {showGate && <PasswordGate onDone={hideGate} />}
            </section>

            <VideoCard />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
