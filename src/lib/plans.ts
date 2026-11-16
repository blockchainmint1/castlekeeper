// Browser-safe plan + pay-as-you-go price list, shared by the public pricing page and the app.
export const PLANS = [
  { id: "free", name: "Free — pay as you go", price: "$0", per: "", blurb: "Upkeep plan, schedule and maintenance log. AI help and photo/video storage draw from your credits." },
  { id: "member_monthly", name: "Member — monthly", price: "$9", per: "/month", blurb: "Site access to Castle Keeper's member tools (more arriving). AI and storage still pay-as-you-go." },
  { id: "member_yearly", name: "Member — yearly", price: "$99", per: "/year", blurb: "Same as monthly, two months free. AI and storage still pay-as-you-go." },
] as const;

// Typical costs (credits drawn per use). Estimates from average usage at current rates.
export const PAYG = [
  { what: "Ask Sir Grimsby / the Keeper a question", cost: "about 3¢" },
  { what: "Ask with a photo (\"what's wrong with this?\")", cost: "about 4–6¢" },
  { what: "Scan an equipment label", cost: "about 3¢" },
  { what: "Survey a new address (listing + climate research)", cost: "about 20–40¢, once per home" },
  { what: "Build or rebuild an upkeep plan", cost: "about 5–10¢" },
  { what: "Read your lease (renters)", cost: "about 10–25¢, once per lease" },
  { what: "Store a photo (≈3 MB)", cost: "about 1¢, one time" },
  { what: "Store a 1-minute phone video (≈100 MB)", cost: "about 40¢, one time" },
] as const;
