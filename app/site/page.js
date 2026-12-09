"use client";

import dynamic from "next/dynamic";

const SiteExperience = dynamic(() => import("../../components/SiteExperience"), { ssr: false });

export default function SitePage() {
  return <SiteExperience />;
}
