"use client"

import { useMemo, useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"

interface WordVerificationProps {
  words: string[]
  onComplete: () => void
}

interface Challenge {
  wordIndex: number
  options: string[]
}

function generateChallenges(words: string[]): Challenge[] {
  const indices: number[] = []
  while (indices.length < 3) {
    const idx = Math.floor(Math.random() * words.length)
    if (!indices.includes(idx)) indices.push(idx)
  }

  return indices.map((wordIndex) => {
    const correct = words[wordIndex]
    const decoys: string[] = []
    while (decoys.length < 3) {
      const d = words[Math.floor(Math.random() * words.length)]
      if (d !== correct && !decoys.includes(d)) decoys.push(d)
    }
    const options = [...decoys, correct].sort(() => Math.random() - 0.5)
    return { wordIndex, options }
  })
}

export function WordVerification({ words, onComplete }: WordVerificationProps) {
  const t = useTranslations("create")
  const challenges = useMemo(() => generateChallenges(words), [words])
  const [step, setStep] = useState(0)
  const [error, setError] = useState(false)

  const current = challenges[step]

  const handleSelect = (word: string) => {
    if (word === words[current.wordIndex]) {
      setError(false)
      if (step + 1 >= 3) {
        onComplete()
      } else {
        setStep(step + 1)
      }
    } else {
      setError(true)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t("step2Title")}</h2>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              data-testid="progress-dot"
              className={`size-2.5 rounded-full transition-colors ${
                i < step
                  ? "bg-primary"
                  : i === step
                    ? "ring-2 ring-primary bg-primary/30"
                    : "bg-muted"
              }`}
            />
          ))}
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("step2Prompt", { number: current.wordIndex + 1 })}
      </p>

      <div className="grid grid-cols-2 gap-3">
        {current.options.map((option) => (
          <Button
            key={option}
            variant="outline"
            onClick={() => handleSelect(option)}
            className="h-12 font-mono text-sm"
          >
            {option}
          </Button>
        ))}
      </div>

      {error ? (
        <p className="text-sm text-destructive animate-in fade-in duration-200">
          {t("step2Wrong")}
        </p>
      ) : null}
    </div>
  )
}
