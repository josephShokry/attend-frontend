import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Attend — People and events",
  description: "Manage people, events, and attendance.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
