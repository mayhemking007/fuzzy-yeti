import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";
import "./workshop.css";
import { Shell } from "../shell";
export const metadata = {
  icons: {
    icon: [16, 32].map((size) => ({
      url: "/brand/optimized/favicon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  },
  title: {
    default: "Fuzzy Yeti | Reading workshop",
    template: "%s | Fuzzy Yeti",
  },
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{let t=localStorage.getItem('fy-theme');document.documentElement.dataset.theme=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch{}`,
          }}
        />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
