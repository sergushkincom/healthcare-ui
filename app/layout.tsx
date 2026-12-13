import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Atkinson_Hyperlegible, Source_Serif_4 } from "next/font/google"
import { siteUrl } from "@/lib/site"
import "./globals.css"

const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
  display: "swap",
})

const serif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-source-serif",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Choose a time · healthcare-ui",
  description: "Preview of an appointment time picker for a fictional clinic visit.",
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    title: "Choose a time · healthcare-ui",
    description: "Preview of an appointment time picker for a fictional clinic visit.",
  },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  )
}
