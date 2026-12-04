import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ThankYou } from "@/components/sections/thank-you"
import { Countdown } from "@/components/sections/countdown"
import type { Viewport } from "next"
import { preload } from "react-dom"
import { LANDING_PHOTO, LANDING_PHOTO_SMALL_MEDIA } from "@/lib/landing-photo"

// The landing photo is dark at the top: older iOS Safari paints the status bar strip in this colour
export const viewport: Viewport = { themeColor: "#121212" }

export default function HomePage() {
  // Start the landing photo download with the page itself, not after the CSS has been parsed
  preload(LANDING_PHOTO.large, { as: "image", fetchPriority: "high", media: "(min-width: 821px)" })
  preload(LANDING_PHOTO.small, { as: "image", fetchPriority: "high", media: LANDING_PHOTO_SMALL_MEDIA })
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 flex flex-col">
        <ThankYou />
        <div id="countdown">
          <Countdown />
        </div>
      </main>
      <Footer />
    </div>
  )
}
