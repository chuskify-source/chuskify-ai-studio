export interface BrandAssetItem {
  id: string;
  name: string;
  category: 'mascot' | 'logo' | 'banner' | 'offer' | 'packaging';
  url: string;
  description: string;
  recommendedFor: string;
}

/**
 * Single source of truth for all official Chuskify assets uploaded by the user.
 * Files live in /public/assets/aistudio/ and are served directly at /assets/aistudio/*.
 */
export const CHUSKIFY_BRAND_ASSETS: BrandAssetItem[] = [
  {
    id: 'asset-male-mascot',
    name: 'Chuskify Boy Mascot',
    category: 'mascot',
    url: '/assets/aistudio/male_mascot_e12a2248.jpeg',
    description: 'Official male cartoon mascot in black hoodie holding steaming kulhad chai with thumbs up.',
    recommendedFor: 'Host scenes, intro hooks, explainers, AI image reference',
  },
  {
    id: 'asset-female-mascot',
    name: 'Chuskify Girl Mascot',
    category: 'mascot',
    url: '/assets/aistudio/mascot_female_18445ec9.jpeg',
    description: 'Official female cartoon mascot in maroon Chai Pe Charcha tee holding steaming kulhad chai.',
    recommendedFor: 'Co-host scenes, dialogue reels, audience Q&A, AI image reference',
  },
  {
    id: 'asset-golden-logo',
    name: 'Chuskify Golden Chai Logo',
    category: 'logo',
    url: '/assets/aistudio/Chuskify_Golden_Chai_Logo_-_Copy_05b4172b.png',
    description: 'Primary black & metallic gold wordmark with steaming chai cup tagline "har sip me Chuskify".',
    recommendedFor: 'Outro logos, watermarks, brand reveals',
  },
  {
    id: 'asset-premium-badge',
    name: 'Premium Chai & Snacks Badge',
    category: 'logo',
    url: '/assets/aistudio/Premium_Chai___Snacks_Badge_-_Copy_082a1406.png',
    description: 'Circular gold crest emblem with steaming kulhad cup and tea leaves.',
    recommendedFor: 'Stickers, top corner seal, packaging promos',
  },
  {
    id: 'asset-logo-collection',
    name: 'Chuskify Logo Collection',
    category: 'logo',
    url: '/assets/aistudio/Chuskify_Premium_Tea_Logo_Collection_-_Copy_769290a9.png',
    description: 'Multi-variant brand logo sheet including mascot cup badge.',
    recommendedFor: 'Style reference, brand kit slides',
  },
  {
    id: 'asset-fb-banner',
    name: 'Creator Banner (Rajwada Indore)',
    category: 'banner',
    url: '/assets/aistudio/banner_fb_-_Copy_afb23184.jpeg',
    description: 'Channel banner featuring sunglasses cartoon host, kulhad chai & Indore Rajwada Palace.',
    recommendedFor: '16:9 YouTube intros, channel trailers, story covers',
  },
  {
    id: 'asset-coming-soon',
    name: 'Coming Soon — Hot Chai Indore',
    category: 'banner',
    url: '/assets/aistudio/Coming_Soon__Hot_Chai_in_Indore_-_Copy_6e0c1cc5.png',
    description: 'Dramatic gold COMING SOON banner with chai splash and Rajwada night backdrop.',
    recommendedFor: 'Launch teasers, countdown reels, final CTA',
  },
  {
    id: 'asset-late-night-delivery',
    name: 'Late-Night Chai Delivery (10 PM–4 AM)',
    category: 'banner',
    url: '/assets/aistudio/Chuskify_Indore__Late-Night_Chai_Delivery-1_-_Copy_5e6b3ee1.png',
    description: 'Late-night Kulhad Chai, Bun Maska & Indori Poha home delivery promo banner.',
    recommendedFor: 'Delivery ads, service reels, food promos',
  },
  {
    id: 'asset-promo-hero',
    name: 'Dark Promotional Hero Banner',
    category: 'banner',
    url: '/assets/aistudio/a_wide_dark_themed_promotional_web_banner_hero_-_Copy_4f71d84b.png',
    description: 'Sleek dark-themed launch banner with crescent gold logo and social links.',
    recommendedFor: 'Website launch scenes, clean outro slides',
  },
  {
    id: 'asset-offer-1',
    name: 'Launch Offer ₹99 (First 20 Users)',
    category: 'offer',
    url: '/assets/aistudio/offer_-_Copy_3c85d1b7.jpeg',
    description: 'Exclusive launch offer graphic highlighting First 20 Users at ₹99/- only.',
    recommendedFor: 'Conversion ads, promotional CTAs',
  },
  {
    id: 'asset-offer-2',
    name: 'Launch Offer ₹99 (Alternate Layout)',
    category: 'offer',
    url: '/assets/aistudio/offer2_-_Copy_2ab3de77.jpeg',
    description: 'Right-aligned launch offer layout ideal for vertical reel overlays.',
    recommendedFor: 'Split-screen promos, offers',
  },
  {
    id: 'asset-chai-label',
    name: 'Chuskify Chai 150ml Label',
    category: 'packaging',
    url: '/assets/aistudio/Chuskify_Chai_-_Copy_5362f406.png',
    description: 'Clean white & gold product cup label "Har Sip Mein Khushboo...".',
    recommendedFor: 'Product showcase, ingredient stories',
  },
  {
    id: 'asset-box-mockup',
    name: 'Ek Chuski Khushi Ki — Box Mockup',
    category: 'packaging',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_05.47.04_-_Copy_f4549c76.jpeg',
    description: 'Full branded packaging showcase with QR code, Rajwada skyline & benefits.',
    recommendedFor: 'Brand reveal, unboxing scenes',
  },
  {
    id: 'asset-qr-services',
    name: 'Our Services & QR Panel',
    category: 'packaging',
    url: '/assets/aistudio/left_-_Copy_56e2adff.jpeg',
    description: 'Services list (Chai, Snacks, Fast Delivery, Made with Love) with QR code.',
    recommendedFor: 'Ending CTA screen, QR scan card',
  },
  {
    id: 'asset-dieline',
    name: 'Full 150ml Packaging Dieline',
    category: 'packaging',
    url: '/assets/aistudio/front__1__-_Copy_704769e1.png',
    description: 'Production flat box dieline in black & gold with nutrition & barcode zones.',
    recommendedFor: 'Behind-the-scenes packaging reels',
  },
];

export const MASCOT_ASSETS = CHUSKIFY_BRAND_ASSETS.filter((a) => a.category === 'mascot');

export const ALLOWED_ASSET_PATHS = new Set(CHUSKIFY_BRAND_ASSETS.map((a) => a.url));
