import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Shelby Video Uploader",
    description: "Upload videos to Shelby network and measure speed",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className="antialiased">
                {children}
            </body>
        </html>
    );
}
