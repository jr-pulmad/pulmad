import type React from "react"
import { cookies } from "next/headers"
import type { Metadata, Viewport } from "next"
import { Manrope, Playfair_Display, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { I18nProvider } from "@/lib/i18n/context"
import { ThemeProvider } from "@/components/theme-provider"
import { NavigationFallback } from "@/components/navigation-fallback"
import "./globals.css"

const _manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
})

const _playfair = Playfair_Display({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
})

const _geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: "Johanna & Rannar | Randmäed",
  description: "Pulmapäeva pildid ja mälestused Alatskivilt, 19. august 2026. Aitäh, et olid meiega!",
  keywords: ["pulmad", "wedding", "Randmäe", "Alatskivi Loss", "2026"],
  authors: [{ name: "Johanna & Rannar Randmäe" }],
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
    ],
    apple: [
      { url: "/favicon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.png",
  },
  openGraph: {
    title: "Johanna & Rannar | Randmäed",
    description: "Photos and memories from the wedding day at Alatskivi, August 19, 2026. Thank you for being with us!",
    type: "website",
    locale: "et_EE",
    alternateLocale: "en_US",
  },
  generator: 'v0.app'
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  // Lets iOS draw the page behind the status bar (iOS 26 Safari, Home Screen); offsets use env(safe-area-inset-*)
  viewportFit: "cover",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const savedLanguage = (await cookies()).get("wedding-lang")?.value
  const initialLanguage = savedLanguage === "en" ? "en" : "et"

  return (
    <html lang="et" suppressHydrationWarning>
      <head>
        {/* Set the theme before first paint so light-mode visitors don't see a dark flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme")}catch(e){}document.documentElement.classList.add((t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light")`,
          }}
        />
      </head>
      <body className="font-sans antialiased min-h-screen bg-background pt-[env(safe-area-inset-top)]">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <I18nProvider initialLanguage={initialLanguage}>{children}</I18nProvider>
        </ThemeProvider>
        <NavigationFallback />
        <Analytics />
      </body>
    </html>
  )
}
