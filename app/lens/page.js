"use client";

import dynamic from "next/dynamic";

const RoomLens = dynamic(() => import("../../components/RoomLens"), { ssr: false });

export default function LensPage() {
  return <RoomLens />;
}
