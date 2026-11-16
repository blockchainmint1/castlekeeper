// Browser-safe plan + pay-as-you-go price list, shared by the public pricing page and the app.
// Base pay-as-you-go price ("X") for one AI question, in cents. Members pay 35% (monthly) or 15% (yearly).
export const BASE_QUESTION_CENTS = 10;
const pct = (r: number) => `${+(BASE_QUESTION_CENTS * r).toFixed(2)}¢`;

export const PLANS = [
  { id: "free", name: "Free", price: "$0", per: "", rate: 1, blurb: "Pay as you go.",
    features: ["1 property", "The basics: address survey, upkeep plan and schedule", "Keep a permanent, fingerprinted maintenance log", "Share a view-only record with your warranty company", "Talk to the cheeky AI knight, Sir Grimsby"],
    payg: `Pay as you go at full price (about ${pct(1)} a question)` },
  { id: "member_monthly", name: "Monthly", price: "$9", per: "/month from credits", rate: 0.35, blurb: "For the keeper who checks in.",
    features: ["Up to 3 properties", "Everything in Free", "Weather watch: freeze, hail and storm alerts (arriving soon)", "Telegram: chat with the Keeper and log jobs with a photo from your phone"],
    payg: `Pay as you go at 65% off (about ${pct(0.35)} a question)` },
  { id: "member_yearly", name: "Yearly", price: "$99", per: "/year from credits", rate: 0.15, blurb: "For the keeper who means it. Two months free.",
    features: ["Unlimited properties", "Everything in Monthly", "Two months free compared with paying monthly", "First in line for new tools as they arrive"],
    payg: `Pay as you go at 85% off (about ${pct(0.15)} a question)` },
] as const;

// Typical costs on the Free plan (credits drawn per use). Members pay 35% / 15% of these.
export const PAYG = [
  { what: "Ask Sir Grimsby / the Keeper a question", cost: "about 10¢" },
  { what: "Ask with a photo (\"what's wrong with this?\")", cost: "about 12–18¢" },
  { what: "Scan an equipment label", cost: "about 10¢" },
  { what: "Survey a new address (listing + climate research)", cost: "about 60¢–$1.20, once per home" },
  { what: "Build or rebuild an upkeep plan", cost: "about 15–30¢" },
  { what: "Read your lease (renters)", cost: "about 30–75¢, once per lease" },
  { what: "Store a photo (≈3 MB)", cost: "about 1¢, one time" },
  { what: "Store a 1-minute phone video (≈100 MB)", cost: "about 40¢, one time" },
] as const;
