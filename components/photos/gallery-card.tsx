"use client"

import { useState } from "react"
import Image from "next/image"
import { ArrowUpRight, Lock } from "lucide-react"

type GalleryCardProps = {
  title: string
  href: string | null
  cover: string
  position: string
  emphasis: "featured" | "secondary"
  locked: boolean
}

export function GalleryCard({ title, href, cover, position, emphasis, locked }: GalleryCardProps) {
  const isFeatured = emphasis === "featured"
  const [loaded, setLoaded] = useState(false)
  const className = `group relative overflow-hidden rounded-2xl border bg-muted border-border/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isFeatured ? "aspect-[4/5] sm:aspect-auto sm:flex-[1.15]" : "aspect-[3/2] sm:aspect-auto sm:flex-[0.3] sm:opacity-80"}`

  const content = (
    <>
      <Image
        src={cover}
        alt=""
        fill
        priority
        onLoad={() => setLoaded(true)}
        className={`object-cover transition duration-700 ${loaded ? "opacity-100" : "opacity-0"} ${position} ${locked ? "scale-110 blur-xl grayscale" : "grayscale group-hover:scale-105 group-hover:grayscale-0"}`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent transition group-hover:from-black/60" />
      {locked && <Lock className="absolute right-5 top-5 h-6 w-6 text-white/80" aria-hidden="true" />}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
        <h2 className={`font-serif ${isFeatured ? "text-3xl" : "text-2xl"}`}>{title}</h2>
        {!locked && href && (
          <ArrowUpRight className="h-5 w-5 opacity-70 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:opacity-100" aria-hidden="true" />
        )}
      </div>
    </>
  )

  if (locked || !href) {
    return (
      <div className={className} aria-disabled="true">
        {content}
      </div>
    )
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  )
}
