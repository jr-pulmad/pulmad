"use client"

import { useActionState, useState } from "react"
import { Lock } from "lucide-react"
import { unlockPhotos, type UnlockPhotosState } from "@/app/photos/actions"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n/context"

const PASSWORD_LENGTH = 5
const initialState: UnlockPhotosState = { error: null }

export function PasswordGate() {
  const { t } = useI18n()
  const [state, formAction, isPending] = useActionState(unlockPhotos, initialState)
  const [password, setPassword] = useState("")

  const errorMessage =
    state.error === "wrong" ? t.photos.wrongPassword : state.error === "unavailable" ? t.photos.unavailable : null
  const characters = Array.from({ length: PASSWORD_LENGTH }, (_, index) => password.charAt(index))
  const activeIndex = Math.min(password.length, PASSWORD_LENGTH - 1)

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/80 p-4 [-webkit-backdrop-filter:blur(14px)] [backdrop-filter:blur(14px)]">
      <form action={formAction} className="w-full max-w-md rounded-2xl border border-border/70 bg-card/95 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-serif text-3xl">{t.photos.gateTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t.photos.gateText}</p>

        <label htmlFor="photos-password" className="sr-only">
          {t.photos.passwordLabel}
        </label>
        <div className="relative mt-6">
          <input
            id="photos-password"
            name="code"
            type="text"
            value={password}
            onChange={(event) => setPassword(event.target.value.slice(0, PASSWORD_LENGTH))}
            maxLength={PASSWORD_LENGTH}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            required
            aria-invalid={errorMessage ? true : undefined}
            aria-describedby={errorMessage ? "photos-password-error" : undefined}
            className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
          />
          <div className="grid grid-cols-5 gap-2 sm:gap-3" aria-hidden="true">
            {characters.map((character, index) => (
              <span
                key={index}
                className={`relative flex aspect-square items-center justify-center rounded-lg border bg-background/60 text-2xl transition ${index === activeIndex ? "border-ring ring-2 ring-ring/30" : "border-border"}`}
              >
                {character}
                {index === activeIndex && password.length < PASSWORD_LENGTH && (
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

        <Button type="submit" size="lg" className="mt-6 w-full" disabled={isPending || password.length === 0}>
          {t.photos.unlock}
        </Button>
      </form>
    </div>
  )
}
