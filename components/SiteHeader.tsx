"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
const links = [["/check", "Check a Message"], ["/practice", "Practice Studio"], ["/resources", "Resources"], ["/about", "About"]];
export function SiteHeader() {
 const pathname = usePathname(); const [open, setOpen] = useState(false);
 const navigation = links.map(([href,label]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>);
 return <header className="site-header"><div className="header-inner"><Link href="/" aria-label="ScamSavvy home" onClick={() => setOpen(false)}><Image src="/brand/scamsavvy-horizontal.svg" alt="ScamSavvy" width={196} height={49} className="brand-logo" priority /></Link><nav className="desktop-nav" aria-label="Site navigation">{navigation}</nav><button className="menu-button" type="button" aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>Menu <span aria-hidden="true">{open ? "×" : "☰"}</span></button></div><nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation" hidden={!open}>{navigation}</nav></header>;
}
