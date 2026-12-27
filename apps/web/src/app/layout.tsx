import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";
import { Shell } from "../shell";
export const metadata = {
  title: {
    default: "Fuzzy Yeti | Reading workshop",
    template: "%s | Fuzzy Yeti",
  },
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
