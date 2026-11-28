import { cookies } from "next/headers";
import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Noto_Sans_Myanmar } from "next/font/google";
import "./globals.css";
import { getI18n } from "@/lib/i18n/server";
import { Chrome } from "./components/chrome";

const latin = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});

const myanmar = Noto_Sans_Myanmar({
  subsets: ["myanmar"],
  variable: "--font-myanmar",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RemitLens",
  description: "A remittance passbook for Myanmar workers in Thailand.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { lang, dictionary } = await getI18n();
  const hidden = (await cookies()).get("hideAmounts")?.value === "1";
  return (
    <html lang={lang}>
      <body className={`${latin.variable} ${myanmar.variable} antialiased`}>
        <Chrome lang={lang} dictionary={dictionary} initialHidden={hidden}>{children}</Chrome>
      </body>
    </html>
  );
}
