/** Donation links (PRD section 12). Shown on the Download page only. Never a paywall. */
export const DONATION_LINKS = {
  buyMeAMalt: {
    href: "https://buymeamalt.com/@baalecruise",
    label: "Sponsor my Jollof",
    image:
      "https://buymeamalt.com/images/treats/responsive/jollof-cutout-224-88cf485cab27.webp",
  },
  goHeartMe: {
    href: "https://goheartme.com/api/widget-click/?widget=cmy71ziq900015ecn3sir35fl",
    image:
      "https://goheartme.com/api/widget-image/?type=goheart-button&user=baalecruise&theme=dark&showHeartCount=false",
    alt: "Support Baale Cruise on GoHeartMe. Send Hearts, Shop Digital Products and Fund What Matters.",
  },
} as const;
