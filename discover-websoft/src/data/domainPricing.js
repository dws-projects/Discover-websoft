export const DOMAIN_DURATIONS = [
  { years: 1, label: "1 Year", price: 2000 },
  { years: 2, label: "2 Years", price: 3800 },
  { years: 3, label: "3 Years", price: 5500 },
  { years: 4, label: "4 Years", price: 7500 },
  { years: 5, label: "5 Years", price: 9500 },
];

export const WEBSITE_HOSTING_DURATIONS = [
  { years: 1, label: "1 Year", price: 4500 },
  { years: 2, label: "2 Years", price: 8500 },
  { years: 3, label: "3 Years", price: 12500 },
  { years: 4, label: "4 Years", price: 17500 },
];

export const WEBSITE_HOSTING_DELIVERABLES = [
  "10 GB - SSD STORAGE",
  "FREE CDN",
  "BACKUP OPTION - MONTHLY",
  "BANDWIDTH - 10K - 20K MONTHLY",
];

export const ECOMMERCE_HOSTING_PLANS = [
  {
    id: "plan-1",
    name: "Plan 1",
    limitLabel: "50 - 100 Products",
    prices: { 1: 8500, 2: 15500, 3: 22500, 4: 30500 },
    deliverables: [
      "20GB - SSD STORAGE",
      "FREE CDN",
      "BACKUP OPTION - MONTHLY",
      "BANDWIDTH - 10K - 40K MONTHLY",
    ],
  },
  {
    id: "plan-2",
    name: "Plan 2",
    limitLabel: "100 - 300 Products",
    prices: { 1: 12500, 2: 20500, 3: 30500, 4: 45500 },
    deliverables: [
      "30GB - SSD STORAGE",
      "FREE CDN",
      "BACKUP OPTION - WEEKLY",
      "BANDWIDTH - 50K - 70K MONTHLY",
    ],
  },
  {
    id: "plan-3",
    name: "Plan 3",
    limitLabel: "300 - 500 Products",
    prices: { 1: 17500, 2: 30500, 3: 45500, 4: 50500 },
    deliverables: [
      "40GB - SSD STORAGE",
      "FREE CDN",
      "BACKUP OPTION - DAILY",
      "BANDWIDTH - 1 LAKH - 1.5 LAKH MONTHLY",
    ],
  },
  {
    id: "plan-4",
    name: "Plan 4",
    limitLabel: "500 - 1000 Products",
    prices: { 1: 20500, 2: 35500, 3: 50500, 4: 55500 },
    deliverables: [
      "50GB - SSD STORAGE",
      "FREE CDN",
      "BACKUP OPTION - DAILY",
      "BANDWIDTH - UPTO 2 LAKH MONTHLY",
    ],
  },
];

export const BUSINESS_EMAIL_TIERS = [
  {
    id: "5gb",
    label: "1 Mail - 5 GB",
    shortLabel: "5 GB",
    prices: { 1: 2000, 2: 3800, 3: 5500, 4: 7500 },
  },
  {
    id: "20gb",
    label: "1 Mail - 20 GB",
    shortLabel: "20 GB",
    prices: { 1: 3000, 2: 5500, 3: 8500, 4: 10500 },
  },
  {
    id: "50gb",
    label: "1 Mail - 50 GB",
    shortLabel: "50 GB",
    prices: { 1: 5000, 2: 8500, 3: 12500, 4: 1500 },
  },
];

export function getBusinessEmailTier(tierId = "5gb") {
  return (
    BUSINESS_EMAIL_TIERS.find((tier) => tier.id === tierId) ||
    BUSINESS_EMAIL_TIERS[0]
  );
}

export function getBusinessEmailPrice(tierId = "5gb", years = 1, count = 1) {
  const mails = Math.max(0, Number(count) || 0);
  if (mails === 0) return 0;
  const tier = getBusinessEmailTier(tierId);
  const unitPrice = tier.prices[Number(years)] ?? tier.prices[1];
  return unitPrice * mails;
}

export function getDomainPrice(years = 1) {
  const match = DOMAIN_DURATIONS.find((item) => item.years === Number(years));
  return match ? match.price : DOMAIN_DURATIONS[0].price;
}

export function getWebsiteHostingPrice(years = 1) {
  const match = WEBSITE_HOSTING_DURATIONS.find(
    (item) => item.years === Number(years)
  );
  return match ? match.price : WEBSITE_HOSTING_DURATIONS[0].price;
}

export function getEcommerceHostingPlan(planId = "plan-1") {
  return (
    ECOMMERCE_HOSTING_PLANS.find((plan) => plan.id === planId) ||
    ECOMMERCE_HOSTING_PLANS[0]
  );
}

export function getEcommerceHostingPrice(planId = "plan-1", years = 1) {
  const plan = getEcommerceHostingPlan(planId);
  return plan.prices[Number(years)] ?? plan.prices[1];
}
