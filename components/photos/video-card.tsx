"use client"

import { useState } from "react"
import Image from "next/image"
import { Film } from "lucide-react"
import { useI18n } from "@/lib/i18n/context"

export function VideoCard() {
  const { t } = useI18n()
  const [loaded, setLoaded] = useState(false)

  return (
    <section aria-label={t.photos.video} aria-disabled="true" className="relative aspect-[3/2] overflow-hidden rounded-2xl border bg-muted border-border/70 sm:aspect-auto sm:h-auto sm:min-h-0 sm:flex-[0.5]">
      <Image
        src="/images/castle-couple-card.jpg"
        alt=""
        fill
        priority
        onLoad={() => setLoaded(true)}
        className={`object-cover object-[center_70%] grayscale transition-opacity duration-700 ${loaded ? "opacity-50" : "opacity-0"}`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/50" />
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <span className="rounded-full border border-white/40 px-5 py-2 text-xs uppercase tracking-[0.25em] text-white">
          {t.photos.comingSoon}
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-5 text-white">
        <Film className="h-5 w-5 opacity-70" aria-hidden="true" />
        <h2 className="font-serif text-2xl">{t.photos.video}</h2>
      </div>
    </section>
  )
}
