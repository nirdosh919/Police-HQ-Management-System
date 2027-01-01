import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Police HQ | Command Centre",
  description:
    "A private demonstration workspace for managing complaints, cases, follow-ups and service reporting.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
