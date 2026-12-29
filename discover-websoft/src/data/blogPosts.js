import webDesignImage from "../assets/service1.png";
import ecommerceImage from "../assets/service3.png";
import maintenanceImage from "../assets/service4.png";
import videoImage from "../assets/service6.png";
import appImage from "../assets/service7.png";
import brandingImage from "../assets/service9.webp";

export const initialBlogPosts = [
  {
    slug: "business-website-convert-visitors",
    title: "What makes a business website turn visitors into customers?",
    category: "Website Design",
    date: "October 12, 2026",
    readTime: "6 min read",
    image: webDesignImage,
    excerpt: "A useful website pairs clear messaging with fast pages, simple navigation, and a next step customers can find.",
    paragraphs: [
      "A business website has a short window to show visitors that they are in the right place. Lead with a clear description of what you offer and who you help, then make it easy to explore the details.",
      "Keep pages quick to load and comfortable to use on phones. Use real examples, straightforward service descriptions, and visible contact options so a visitor can move from browsing to asking a question without friction.",
      "Review the page regularly. Analytics and customer questions can show where people hesitate, which sections need clearer answers, and which calls to action are doing their job.",
    ],
  },
  {
    slug: "planning-ecommerce-website",
    title: "Planning an e-commerce website before the first product goes live",
    category: "E-commerce",
    date: "October 5, 2026",
    readTime: "5 min read",
    image: ecommerceImage,
    excerpt: "Product structure, payments, delivery, and returns all shape the shopping experience from day one.",
    paragraphs: [
      "An online store is easier to grow when its product categories, variants, and inventory rules are planned before launch. Start with the way customers will browse and compare your products.",
      "Map the full order journey: payment, shipping, confirmation emails, cancellations, and returns. Testing each step on a phone can uncover confusion before customers encounter it.",
      "Launch with the essentials, measure what shoppers use, and expand features as the business learns what customers need.",
    ],
  },
  {
    slug: "website-maintenance-checklist",
    title: "A practical website maintenance checklist for small businesses",
    category: "Website Care",
    date: "September 28, 2026",
    readTime: "4 min read",
    image: maintenanceImage,
    excerpt: "Regular backups, updates, security checks, and form testing help keep a business site dependable.",
    paragraphs: [
      "Website maintenance is a routine, not a one-time task. Keep software and dependencies updated, verify backups, and check that contact and enquiry forms still reach the right inbox.",
      "Review the site on current mobile and desktop browsers. Look for broken links, outdated offers, slow pages, and content that no longer reflects the business.",
      "A simple monthly checklist makes issues easier to catch early and gives the team a record of what changed.",
    ],
  },
  {
    slug: "measurable-digital-marketing-plan",
    title: "How to make a digital marketing plan easier to measure",
    category: "Digital Marketing",
    date: "September 19, 2026",
    readTime: "7 min read",
    image: videoImage,
    excerpt: "Choose a business goal first, then connect each channel and campaign to a small set of useful measures.",
    paragraphs: [
      "Start with a specific business outcome such as qualified enquiries, repeat purchases, or stronger awareness in a target market. That gives each campaign a clear purpose.",
      "Choose measures that reflect the goal. Traffic alone may not show whether the campaign is reaching likely customers, so pair it with actions such as enquiries, bookings, or sales.",
      "Review results at a regular interval and adjust one part of the plan at a time. Consistent tracking helps separate useful improvements from noise.",
    ],
  },
  {
    slug: "when-to-invest-in-mobile-app",
    title: "When should a business invest in a mobile app?",
    category: "Apps & Technology",
    date: "September 10, 2026",
    readTime: "5 min read",
    image: appImage,
    excerpt: "An app is most useful when it solves a repeat customer need that a responsive website cannot handle as well.",
    paragraphs: [
      "A mobile app makes sense when customers have a recurring task, benefit from device features, or need a more direct way to stay connected with a service.",
      "Before development, validate the core use case with customers and compare it with improving the mobile website. That helps control cost and keeps the first version focused.",
      "Define what success looks like, release a small useful product, and use feedback to guide the next round of improvements.",
    ],
  },
  {
    slug: "recognizable-brand-every-channel",
    title: "Building a brand customers can recognize across every channel",
    category: "Branding",
    date: "September 2, 2026",
    readTime: "4 min read",
    image: brandingImage,
    excerpt: "Consistent visuals and a clear voice make it easier for people to recognize and trust a business.",
    paragraphs: [
      "A recognizable brand begins with a clear position: what the business does, who it serves, and why customers should remember it.",
      "Apply the same visual rules and writing voice across the website, social channels, proposals, and customer communications. Consistency helps every interaction feel connected.",
      "As the business grows, document these decisions in a simple brand guide so teams and partners can apply them reliably.",
    ],
  },
].map((post, index) => ({ ...post, _id: `starter-${index}`, published: true }));
