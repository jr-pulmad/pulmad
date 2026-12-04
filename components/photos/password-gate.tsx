"use client"

import { useActionState, useEffect, useRef, useState, type CSSProperties } from "react"
import { useRouter } from "next/navigation"
import { Heart, Lock, LockOpen } from "lucide-react"
import { unlockPhotos, type UnlockPhotosState } from "@/app/photos/actions"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n/context"
import styles from "./password-gate.module.css"

const PASSWORD_LENGTH = 5
const PASSWORD_REQUEST_EMAIL = "kirjaordu@gmail.com"
const DISSOLVE_AFTER_MS = 1800
const REFRESH_AFTER_MS = 2250
const CLEAR_AFTER_SHAKE_MS = 450
// 8 hearts evenly around the lock, alternating near/far
const BURST_OFFSETS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2 - Math.PI / 2
  const radius = i % 2 ? 58 : 78
  return { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius) }
})
const initialState: UnlockPhotosState = { error: null, unlocked: false, attempt: 0 }

export function PasswordGate() {
  const { t } = useI18n()
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, formAction, isPending] = useActionState(unlockPhotos, initialState)
  const [password, setPassword] = useState("")
  const [isDissolving, setIsDissolving] = useState(false)

  const errorMessage =
    state.error === "wrong" ? t.photos.wrongPassword : state.error === "unavailable" ? t.photos.unavailable : null
  const isComplete = password.length === PASSWORD_LENGTH
  const characters = Array.from({ length: PASSWORD_LENGTH }, (_, index) => password.charAt(index))
  const activeIndex = Math.min(password.length, PASSWORD_LENGTH - 1)
  const passwordRequestHref = `mailto:${PASSWORD_REQUEST_EMAIL}?subject=${encodeURIComponent(t.photos.requestPasswordSubject)}&body=${encodeURIComponent(t.photos.requestPasswordBody)}`

  // Wrong code: let the shake play, then empty the boxes for a fresh try
  useEffect(() => {
    if (state.error !== "wrong") return
    const timer = window.setTimeout(() => {
      setPassword("")
      inputRef.current?.focus()
    }, CLEAR_AFTER_SHAKE_MS)
    return () => window.clearTimeout(timer)
  }, [state.attempt, state.error])

  useEffect(() => {
    if (!state.unlocked) return
    const dissolveTimer = window.setTimeout(() => setIsDissolving(true), DISSOLVE_AFTER_MS)
    const refreshTimer = window.setTimeout(() => router.refresh(), REFRESH_AFTER_MS)
    return () => {
      window.clearTimeout(dissolveTimer)
      window.clearTimeout(refreshTimer)
    }
  }, [state.unlocked, router])

  return (
    <div
      className={`absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/80 p-4 [-webkit-backdrop-filter:blur(14px)] [backdrop-filter:blur(14px)] ${isDissolving ? styles.dissolve : ""}`}
    >
      <form
        ref={formRef}
        action={formAction}
        className="w-full max-w-md rounded-2xl border border-border/70 bg-card/95 p-6 text-center shadow-2xl sm:p-8"
      >
        {state.unlocked ? (
          <div role="status" className="flex h-72 items-center justify-center">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <span
                className={`absolute inset-0 rounded-full border-2 border-primary ${styles.ring}`}
                aria-hidden="true"
              />
              {BURST_OFFSETS.map((offset, index) => (
                <Heart
                  key={index}
                  aria-hidden="true"
                  className={`text-primary ${styles.burstHeart}`}
                  style={
                    {
                      "--dx": `${offset.x}px`,
                      "--dy": `${offset.y}px`,
                      animationDelay: `${index * 70}ms`,
                    } as CSSProperties
                  }
                />
              ))}
              <span
                className={`relative flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground ${styles.unlockPop}`}
              >
                <Lock className={`absolute h-8 w-8 ${styles.lockClosed}`} aria-hidden="true" />
                <LockOpen className={`absolute h-8 w-8 ${styles.lockOpen}`} aria-hidden="true" />
              </span>
            </div>
            <span className="sr-only">{t.photos.unlocked}</span>
          </div>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-serif text-3xl">{t.photos.gateTitle}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t.photos.gateText.split("{email}")[0]}
              <strong className="font-medium text-foreground">{PASSWORD_REQUEST_EMAIL}</strong>
              {t.photos.gateText.split("{email}")[1]}
            </p>

            <label htmlFor="photos-password" className="sr-only">
              {t.photos.passwordLabel}
            </label>
            <div className="relative mt-6">
              <input
                ref={inputRef}
                id="photos-password"
                name="code"
                type="text"
                value={password}
                onChange={(event) => {
                  const next = event.target.value.slice(0, PASSWORD_LENGTH)
                  setPassword(next)
                  if (next.length === PASSWORD_LENGTH) formRef.current?.requestSubmit()
                }}
                maxLength={PASSWORD_LENGTH}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                required
                aria-invalid={errorMessage ? true : undefined}
                aria-describedby={errorMessage ? "photos-password-error" : undefined}
                className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
              />
              <div
                key={state.attempt}
                className={`grid grid-cols-5 gap-2 sm:gap-3 ${state.error === "wrong" ? styles.shake : ""}`}
                aria-hidden="true"
              >
                {characters.map((character, index) => (
                  <span
                    key={`${index}-${character}`}
                    className={`relative flex aspect-square items-center justify-center rounded-lg border bg-background/60 text-2xl transition ${index === activeIndex ? "border-ring ring-2 ring-ring/30" : character ? "border-primary/60" : "border-border"} ${character ? styles.digit : ""}`}
                  >
                    {character}
                    {index === password.length - 1 && (
                      <Heart
                        aria-hidden="true"
                        className={`pointer-events-none fill-current text-primary ${styles.heart}`}
                      />
                    )}
                    {index === activeIndex && !isComplete && (
                      <span className="absolute h-7 w-px animate-pulse bg-foreground" />
                    )}
                  </span>
                ))}
              </div>
            </div>

            {errorMessage && (
              <p id="photos-password-error" role="alert" className="mt-3 text-sm text-destructive">
                {errorMessage}
              </p>
            )}

            <Button type="submit" size="lg" className="mt-6 w-full" disabled={isPending || !isComplete}>
              {t.photos.unlock}
            </Button>

            <a
              href={passwordRequestHref}
              className="mt-4 inline-block rounded-sm text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t.photos.requestPasswordLink}
            </a>
          </>
        )}
      </form>
    </div>
  )
}
