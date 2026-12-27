import type { ReactNode } from "react";
export const metadata = { title: "Fuzzy Yeti" };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ background: "#F2EFE5", color: "#25372D", margin: "10vw" }}>
        {children}
      </body>
    </html>
  );
}
