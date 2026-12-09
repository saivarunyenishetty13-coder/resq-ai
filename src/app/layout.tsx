import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RESQ AI - Emergency Operations",
  description: "Autonomous emergency response and supply chain coordination",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
