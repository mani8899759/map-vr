import "./globals.css";

export const metadata = {
  title: "MAP/AR · Revised Ground Floor",
  description: "Walk the revised ground-floor plan in 3D and preview it at the site in AR.",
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
