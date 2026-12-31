import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"AI Developer Studio",description:"مساحة عمل سحابية لتحليل المشاريع وتطويرها بموافقة المستخدم"};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="ar" dir="rtl"><body>{children}</body></html>;}
