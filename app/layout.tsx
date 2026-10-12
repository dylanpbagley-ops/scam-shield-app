import type { Metadata } from "next";
import { Manrope, Atkinson_Hyperlegible_Next } from "next/font/google";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", display: "swap", adjustFontFallback: false });
export const metadata: Metadata = { title: { default: "ScamSavvy | Helping seniors avoid scams", template: "%s | ScamSavvy" }, description: "Free scam-awareness tools and student-led community workshops. Take a minute, check independently, and practice your response." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
 return <html lang="en" className={`${manrope.variable} ${atkinson.variable}`}><body><div className="site-wrap"><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><main id="main-content" className="site-main">{children}</main><footer className="site-footer"><span>ScamSavvy</span><Link href="/privacy">Privacy</Link></footer></div></body></html>;
}
