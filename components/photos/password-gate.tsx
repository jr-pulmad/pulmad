"use client"

import { useActionState, useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import dynamic from "next/dynamic"
import { Heart, Lock, LockOpen } from "lucide-react"
import { unlockPhotos, type UnlockPhotosState } from "@/app/photos/actions"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n/context"
import styles from "./password-gate.module.css"

const PASSWORD_LENGTH = 5
const PASSWORD_REQUEST_EMAIL = "kirjaordu@gmail.com"
// The blur lifts when the 3D lock covers the screen; these are fallbacks for reduced motion or a failed 3D load
const FALLBACK_REVEAL_MS = 6000
const REDUCED_MOTION_REVEAL_MS = 600
const DISSOLVE_MS = 450
const CLEAR_AFTER_SHAKE_MS = 450
const loadUnlockScene = () => import("./unlock-scene").then((m) => m.UnlockScene)
const UnlockScene = dynamic(loadUnlockScene, { ssr: false })
const initialState: UnlockPhotosState = { error: null, unlocked: false, attempt: 0 }

export function PasswordGate({ onDone }: { onDone: () => void }) {
  const { t } = useI18n()
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, formAction, isPending] = useActionState(unlockPhotos, initialState)
  const [password, setPassword] = useState("")
  const [isDissolving, setIsDissolving] = useState(false)

  const errorMessage =
    state.error === "wrong"
      ? t.photos.wrongPassword
      : state.error === "tooMany"
        ? t.photos.tooManyAttempts
        : state.error === "unavailable"
          ? t.photos.unavailable
          : null
  const isComplete = password.length === PASSWORD_LENGTH
  const characters = Array.from({ length: PASSWORD_LENGTH }, (_, index) => password.charAt(index))
  const activeIndex = Math.min(password.length, PASSWORD_LENGTH - 1)
  const passwordRequestHref = `mailto:${PASSWORD_REQUEST_EMAIL}?subject=${encodeURIComponent(t.photos.requestPasswordSubject)}&body=${encodeURIComponent(t.photos.requestPasswordBody)}`

  // Wrong code: let the shake play, then empty the boxes for a fresh try
  useEffect(() => {
    if (state.error !== "wrong" && state.error !== "tooMany") return
    const timer = window.setTimeout(() => {
      setPassword("")
      inputRef.current?.focus()
    }, CLEAR_AFTER_SHAKE_MS)
    return () => window.clearTimeout(timer)
  }, [state.attempt, state.error])

  // Fetch three.js while the guest types, so the unlock starts instantly.
  // Autofocus only with a mouse: on phones it would pop the keyboard over the page
  useEffect(() => {
    loadUnlockScene()
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true })
  }, [])

  // Phones: once the keyboard is up, scroll the card so the title, boxes and button sit above it.
  // On short screens the boxes win. Desktop never scrolls
  const bringIntoView = () => {
    if (!window.matchMedia("(pointer: coarse)").matches) return
    const align = () => {
      const form = formRef.current
      const boxes = inputRef.current?.parentElement
      const button = form?.querySelector("button[type=submit]")
      if (!form || !boxes || !button) return
      const header = document.querySelector("header")?.offsetHeight ?? 0
      const visible = (window.visualViewport?.height ?? window.innerHeight) - header - 32
      const title = form.querySelector("h2") ?? boxes
      const fits = button.getBoundingClientRect().bottom - title.getBoundingClientRect().top <= visible
      const anchor = fits ? title : boxes
      window.scrollTo({ top: anchor.getBoundingClientRect().top + window.scrollY - header - 16, behavior: "smooth" })
    }
    window.visualViewport?.addEventListener("resize", align, { once: true })
    window.setTimeout(align, 400)
  }

  // Only read on the client: isPending and unlocked are never true during server rendering
  const checking = isPending || state.unlocked
  const reduceMotion = checking && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const reveal = useCallback(() => setIsDissolving(true), [])

  useEffect(() => {
    if (!state.unlocked) return
    const timer = window.setTimeout(reveal, reduceMotion ? REDUCED_MOTION_REVEAL_MS : FALLBACK_REVEAL_MS)
    return () => window.clearTimeout(timer)
  }, [state.unlocked, reduceMotion, reveal])

  useEffect(() => {
    if (!isDissolving) return
    const timer = window.setTimeout(onDone, DISSOLVE_MS)
    return () => window.clearTimeout(timer)
  }, [isDissolving, onDone])

  return (
    <div
      className={`absolute inset-0 z-10 flex items-start justify-center rounded-2xl bg-background/80 p-3 pt-6 sm:items-center sm:p-4 [-webkit-backdrop-filter:blur(14px)] [backdrop-filter:blur(14px)] ${isDissolving ? styles.dissolve : ""}`}
    >
      {/* Mounted while the code is checked, so the 3D scene is ready the moment it's correct */}
      {checking &&
        !reduceMotion &&
        createPortal(<UnlockScene anchorRef={formRef} play={state.unlocked} onCovered={reveal} />, document.body)}
      <form
        ref={formRef}
        action={formAction}
        className={`w-full max-w-md rounded-2xl border border-border/70 bg-card/95 p-5 text-center shadow-2xl transition duration-300 sm:p-8 short:max-w-sm short:p-5 ${state.unlocked && !reduceMotion ? "scale-95 opacity-0" : ""}`}
      >
        {state.unlocked ? (
          <div role="status" className="flex h-72 items-center justify-center">
            {reduceMotion && (
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <LockOpen className="h-8 w-8" aria-hidden="true" />
              </span>
            )}
            <span className="sr-only">{t.photos.unlocked}</span>
          </div>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border short:hidden">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-serif text-2xl sm:text-3xl short:mt-0 short:text-2xl">{t.photos.gateTitle}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t.photos.gateText.split("{email}")[0]}
              <strong className="font-medium text-foreground">{PASSWORD_REQUEST_EMAIL}</strong>
              {t.photos.gateText.split("{email}")[1]}
            </p>

            <label htmlFor="photos-password" className="sr-only">
              {t.photos.passwordLabel}
            </label>
            <div className="relative mt-6 short:mt-4">
              <input
                ref={inputRef}
                id="photos-password"
                name="code"
                type="text"
                value={password}
                onFocus={bringIntoView}
                onChange={(event) => {
                  const next = event.target.value.toUpperCase().slice(0, PASSWORD_LENGTH)
                  setPassword(next)
                  if (next.length === PASSWORD_LENGTH) formRef.current?.requestSubmit()
                }}
                maxLength={PASSWORD_LENGTH}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                required
                aria-invalid={errorMessage ? true : undefined}
                aria-describedby={errorMessage ? "photos-password-error" : undefined}
                className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
              />
              <div
                key={state.attempt}
                className={`grid grid-cols-5 gap-2 sm:gap-3 ${state.error === "wrong" || state.error === "tooMany" ? styles.shake : ""}`}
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

            <Button type="submit" size="lg" className="mt-6 w-full short:mt-4" disabled={isPending || !isComplete}>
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
