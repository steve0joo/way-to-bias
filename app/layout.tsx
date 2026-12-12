import type { Metadata, Viewport } from "next";
import { Anton, Inter, Noto_Sans_KR } from "next/font/google";
import { DeviceFrame } from "@/components/ui/DeviceFrame";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});
const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  weight: ["500", "700"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Road to Bias",
  description: "Find your way to your bias's concert",
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${inter.variable} ${notoSansKr.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <DeviceFrame>{children}</DeviceFrame>
      </body>
    </html>
  );
}
