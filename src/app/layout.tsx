import type { Metadata } from "next";
import { DemoOperationsProvider } from "@/components/DemoOperationsProvider";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "RESQ AI - Emergency Operations",
  description: "RESQ AI fictional emergency-response coordination demonstration; not an operational emergency service.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full"><DemoOperationsProvider>{children}</DemoOperationsProvider></body>
    </html>
  );
}
