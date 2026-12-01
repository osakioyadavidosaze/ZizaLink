"use client";

import { Download, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

export default function ProfileQR({ url }: { url: string }) {
  const [image, setImage] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { width: 360, margin: 2, color: { dark: "#09090b", light: "#ffffff" } })
      .then((result) => { if (active) setImage(result); })
      .catch((error: unknown) => console.error("Could not generate profile QR code", error));
    return () => { active = false; };
  }, [url]);
  return (
    <div className="glass card flex items-center gap-4">
      {image ? <img src={image} alt={`QR code for ${url}`} className="h-20 w-20 rounded-lg bg-white p-1" /> : <span className="grid h-20 w-20 place-items-center rounded-lg bg-white/10"><QrCode size={25} /></span>}
      <div className="min-w-0 flex-1"><h3 className="font-semibold">Your share QR</h3><p className="mt-1 truncate text-xs muted">{url}</p></div>
      {image && <a className="button-secondary !p-2.5" download="ziza-link-qr.png" href={image} aria-label="Download QR code"><Download size={17} /></a>}
    </div>
  );
}
