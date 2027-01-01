import type { CSSProperties } from "react";
import { DONATION_LINKS } from "@/config/donations";

/**
 * Donation embeds (PRD section 12). Both open in a new tab. The app takes no payments.
 * Styles match the embed code supplied by the owner.
 */

const malt: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  boxSizing: "border-box",
  padding: "12px 24px",
  background: "#3e654e",
  color: "#ffffff",
  border: "1px solid #3e654e",
  borderRadius: 12,
  boxShadow: "0 3px 0 #23382c",
  textDecoration: "none",
  fontSize: 14,
  fontWeight: 700,
  lineHeight: 1.3,
  fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const maltImg: CSSProperties = {
  boxSizing: "border-box",
  width: 30,
  height: 30,
  margin: "-6px 0 -6px -10px",
  padding: 2,
  background: "#ffffff",
  borderRadius: "50%",
  objectFit: "contain",
  flexShrink: 0,
};

export function DonationButtons() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <a
        href={DONATION_LINKS.buyMeAMalt.href}
        target="_blank"
        rel="noopener noreferrer"
        style={malt}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={DONATION_LINKS.buyMeAMalt.image} alt="" width={30} height={30} style={maltImg} />
        {DONATION_LINKS.buyMeAMalt.label}
      </a>

      <a
        href={DONATION_LINKS.goHeartMe.href}
        target="_blank"
        rel="noopener noreferrer"
        className="block max-w-[320px]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={DONATION_LINKS.goHeartMe.image}
          alt={DONATION_LINKS.goHeartMe.alt}
          width={320}
          height={85}
          style={{ maxWidth: "100%", display: "block" }}
        />
      </a>
    </div>
  );
}
