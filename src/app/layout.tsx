import type { Metadata } from "next";
import { Anuphan, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const anuphan = Anuphan({ subsets: ["thai", "latin"], variable: "--font-anuphan" });
const plexMono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: "Bangkok Envelope",
  description: "What you can build on a Bangkok plot, in 3D.",
};

// Runs before paint so the saved (or system) theme and language apply with no flash.
// Keys must match src/components/shell/prefs.ts.
const prefsScript = `try{var d=document.documentElement,s=localStorage,m=matchMedia('(prefers-color-scheme: dark)');
var a=function(){d.classList.toggle('dark',(s.getItem('theme')||(m.matches?'dark':'light'))==='dark')};a();m.addEventListener('change',a);
var l=new URLSearchParams(location.search).get('lang')||s.getItem('lang');if(l==='th'||l==='en')d.lang=l}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The prefs script edits class and lang before hydration.
    <html lang="en" suppressHydrationWarning className={`${anuphan.variable} ${plexMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
