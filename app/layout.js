import "./globals.css";

export const metadata = {
  title: "Site AR Viewer",
  description: "See the finished room over the real site.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Site AR", statusBarStyle: "black-translucent" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0e0f12",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
