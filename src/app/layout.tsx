import { DM_Sans, JetBrains_Mono } from "next/font/google"
import { NextIntlClientProvider } from "next-intl"
import { Toaster } from "sonner"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Providers } from "@/app/providers"
import { cn } from "@/lib/utils"

import type { Metadata } from "next"

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" })

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "TON Wallet",
  description: "Self-custodial TON testnet wallet",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        jetbrainsMono.variable,
        "font-sans",
        dmSans.variable,
      )}
    >
      <body>
        <ThemeProvider>
          <NextIntlClientProvider>
            <Providers>
              <div className="mx-auto min-h-svh max-w-md">{children}</div>
              <Toaster position="top-center" />
            </Providers>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
