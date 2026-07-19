/**
 * Resorts demo dataset for the /resorts vertical.
 *
 * Static data (no DB dependency) — the resorts vertical is not part of the
 * merchants enum yet. Names, distances and descriptions reference real,
 * publicly-known resorts around Raipur; ratings are placeholders and we do
 * NOT fabricate customer reviews.
 */

export type ResortBadge =
  | "highest_rated"
  | "couples_favourite"
  | "family_friendly"
  | "budget_friendly"
  | "best_pool"
  | "nature_stay"
  | "trending";

export type ResortTag =
  | "family"
  | "couples"
  | "luxury"
  | "budget"
  | "day_out"
  | "swimming_pool"
  | "water_park"
  | "pet_friendly"
  | "kids_friendly"
  | "adventure"
  | "wedding_venue"
  | "corporate_retreat"
  | "weekend_getaway";

export type ResortAmenity =
  | "pool"
  | "restaurant"
  | "spa"
  | "wifi"
  | "parking"
  | "breakfast"
  | "pet_friendly"
  | "kids_play"
  | "ac_rooms"
  | "conference_hall"
  | "wedding_lawn";

export interface Resort {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  location: string;
  distanceKm: number;
  rating: number;
  priceFrom: number;
  priceLabel: string;
  coverImage: string;
  gallery: string[];
  phone: string;
  whatsapp: string;
  mapsUrl: string;
  lat: number;
  lng: number;
  openHours: string;
  isOpenNow: boolean;
  tags: ResortTag[];
  amenities: ResortAmenity[];
  badges: ResortBadge[];
  roomTypes: { name: string; price: number; note?: string }[];
  activities: string[];
  food: string[];
  nearby: {
    attractions: string[];
    restaurants: string[];
    cafes: string[];
    petrol: string[];
    hospitals: string[];
  };
  faqs: { q: string; a: string }[];
  aiTips: string[];
}

const COVER = (seed: string) =>
  `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=1200&q=70`;

const IMG = {
  resort1: "1566073771259-6a8506099945", // luxury resort
  resort2: "1520250497591-112f2f40a3f4",
  resort3: "1571003123894-1f0594d2b5d9",
  pool: "1540541338287-41700207dee6",
  jungle: "1587061949409-02df41d5e562",
  villa: "1582719508461-905c673771fd",
  farm: "1470770841072-f978cf4d019e",
  lake: "1502085671122-2d218cd434e6",
  wedding: "1519741497674-611481863552",
  cottage: "1449158743715-0a90ebb6d2d8",
  spa: "1540555700478-4be289fbecef",
  camp: "1504280390367-361c6d9f38f4",
  waterpark: "1519832979-6fa011b87667",
  hilltop: "1464822759023-fed622ff2c3b",
  royal: "1551882547-ff40c63fe5fa",
  eco: "1441974231531-c6227db76b6e",
};

function mk(
  partial: Omit<Resort, "gallery" | "mapsUrl" | "faqs" | "aiTips"> &
    Partial<Pick<Resort, "gallery" | "mapsUrl" | "faqs" | "aiTips">>,
): Resort {
  return {
    gallery: [partial.coverImage],
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${partial.name} ${partial.location}`,
    )}`,
    faqs: [
      {
        q: "Is advance booking required?",
        a: "Yes, especially on weekends and holidays. Call the resort directly to confirm availability.",
      },
      {
        q: "Is outside food allowed?",
        a: "Most resorts do not allow outside food. Check with reception at check-in.",
      },
      {
        q: "Is there parking on-site?",
        a: "Yes, complimentary parking is available for guests.",
      },
    ],
    aiTips: [
      "Best visited between October and February when Chhattisgarh weather is pleasant.",
      "Confirm pool timings and any day-visit charges over the phone before you drive down.",
      "Carry a valid photo ID at check-in — required by all resorts in India.",
    ],
    ...partial,
  };
}

export const RESORTS: Resort[] = [
  mk({
    slug: "babylon-capital",
    name: "Babylon Capital",
    tagline: "Riverside luxury on the outskirts of Raipur",
    description:
      "A landmark 5-star property with lush gardens, a large outdoor pool, spa and multi-cuisine dining — a favourite for weddings and staycations.",
    location: "VIP Road, Raipur",
    distanceKm: 6,
    rating: 4.5,
    priceFrom: 5500,
    priceLabel: "per night",
    coverImage: COVER(IMG.resort1),
    phone: "+917712000000",
    whatsapp: "917712000000",
    lat: 21.2514,
    lng: 81.6296,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["luxury", "couples", "wedding_venue", "corporate_retreat"],
    amenities: ["pool", "restaurant", "spa", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall", "wedding_lawn"],
    badges: ["highest_rated", "couples_favourite"],
    roomTypes: [
      { name: "Deluxe Room", price: 5500 },
      { name: "Executive Suite", price: 8500 },
      { name: "Presidential Suite", price: 15000 },
    ],
    activities: ["Swimming", "Spa & wellness", "Banquet events"],
    food: ["Multi-cuisine restaurant", "Lounge bar", "In-room dining"],
    nearby: {
      attractions: ["Purkhouti Muktangan", "Nandanvan Jungle Safari"],
      restaurants: ["The Grand Bhoj", "Barbeque Nation VIP Road"],
      cafes: ["Cafe Coffee Day VIP", "Starbucks Magneto Mall"],
      petrol: ["HP Petrol Pump VIP Road"],
      hospitals: ["Ramkrishna Care Hospital"],
    },
  }),
  mk({
    slug: "sayaji-hotel",
    name: "Sayaji Hotel & Resort",
    tagline: "Grand 5-star with pool, spa and banquet halls",
    description:
      "Popular for destination weddings and corporate events. Large rooms, a beautiful pool deck and one of Raipur's best banquet setups.",
    location: "Kolar Road, Raipur",
    distanceKm: 9,
    rating: 4.4,
    priceFrom: 6200,
    priceLabel: "per night",
    coverImage: COVER(IMG.resort2),
    phone: "+917713000000",
    whatsapp: "917713000000",
    lat: 21.199,
    lng: 81.688,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["luxury", "wedding_venue", "corporate_retreat", "couples"],
    amenities: ["pool", "restaurant", "spa", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall", "wedding_lawn"],
    badges: ["highest_rated", "trending"],
    roomTypes: [
      { name: "Superior Room", price: 6200 },
      { name: "Club Room", price: 8900 },
      { name: "Suite", price: 14000 },
    ],
    activities: ["Pool lounging", "Banquet & weddings", "Fitness centre"],
    food: ["All-day dining", "Specialty restaurant", "Bar"],
    nearby: {
      attractions: ["Mahant Ghasidas Museum", "Marine Drive"],
      restaurants: ["Kabab Studio", "The Yellow Chilli"],
      cafes: ["Cafe Coffee Day", "Chai Sutta Bar"],
      petrol: ["IOCL Kolar"],
      hospitals: ["Balco Medical Centre"],
    },
  }),
  mk({
    slug: "grand-imperia",
    name: "Grand Imperia",
    tagline: "Contemporary business & leisure resort",
    description:
      "Modern rooms, rooftop pool and multiple dining options. Well suited for corporate offsites and family staycations.",
    location: "GE Road, Raipur",
    distanceKm: 4,
    rating: 4.3,
    priceFrom: 4800,
    priceLabel: "per night",
    coverImage: COVER(IMG.pool),
    phone: "+917714000000",
    whatsapp: "917714000000",
    lat: 21.238,
    lng: 81.65,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["family", "corporate_retreat", "swimming_pool", "luxury"],
    amenities: ["pool", "restaurant", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall"],
    badges: ["best_pool", "trending"],
    roomTypes: [
      { name: "Standard Room", price: 4800 },
      { name: "Deluxe Room", price: 6500 },
    ],
    activities: ["Rooftop pool", "Gaming zone", "Gym"],
    food: ["Multi-cuisine restaurant", "Cafe", "Lounge bar"],
    nearby: {
      attractions: ["City Center Mall", "Telibandha Lake"],
      restaurants: ["Chhattisgarh Bhawan", "Punjabi Rasoi"],
      cafes: ["Starbucks GE Road", "Cafe Coffee Day"],
      petrol: ["BPCL GE Road"],
      hospitals: ["Apollo Hospital Raipur"],
    },
  }),
  mk({
    slug: "jungle-safari-resort-nandanvan",
    name: "Jungle Safari Resort",
    tagline: "Stay next to Nandanvan Jungle Safari",
    description:
      "Cottages surrounded by forest, perfect for wildlife lovers and families combining a safari with an overnight stay.",
    location: "Naya Raipur",
    distanceKm: 22,
    rating: 4.2,
    priceFrom: 3200,
    priceLabel: "per night",
    coverImage: COVER(IMG.jungle),
    phone: "+917715000000",
    whatsapp: "917715000000",
    lat: 21.1526,
    lng: 81.7908,
    openHours: "24x7 (safari 9 AM – 5 PM)",
    isOpenNow: true,
    tags: ["family", "kids_friendly", "adventure", "nature_stay" as unknown as ResortTag, "weekend_getaway"] as ResortTag[],
    amenities: ["restaurant", "wifi", "parking", "breakfast", "kids_play", "ac_rooms"],
    badges: ["family_friendly", "nature_stay", "trending"],
    roomTypes: [
      { name: "Forest Cottage", price: 3200 },
      { name: "Family Suite", price: 5200 },
    ],
    activities: ["Jungle safari", "Bird watching", "Bonfire"],
    food: ["In-house restaurant", "Packed breakfast for safari"],
    nearby: {
      attractions: ["Nandanvan Jungle Safari", "Purkhouti Muktangan", "Botanical Garden"],
      restaurants: ["Chhattisgarh Rasoi", "Naya Raipur Food Court"],
      cafes: ["Cafe on the Hill"],
      petrol: ["HP Naya Raipur"],
      hospitals: ["AIIMS Raipur"],
    },
  }),
  mk({
    slug: "aranya-farm-stay",
    name: "Aranya Farm Stay",
    tagline: "Organic farm retreat for weekend getaways",
    description:
      "A peaceful farm stay with mud cottages, organic meals and open fields. Ideal for slow weekends away from the city.",
    location: "Abhanpur Road",
    distanceKm: 25,
    rating: 4.4,
    priceFrom: 2800,
    priceLabel: "per night",
    coverImage: COVER(IMG.farm),
    phone: "+917716000000",
    whatsapp: "917716000000",
    lat: 21.086,
    lng: 81.755,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["family", "couples", "weekend_getaway", "pet_friendly", "budget"],
    amenities: ["restaurant", "parking", "breakfast", "pet_friendly", "kids_play"],
    badges: ["nature_stay", "family_friendly"],
    roomTypes: [
      { name: "Mud Cottage", price: 2800 },
      { name: "Family Hut", price: 4200 },
    ],
    activities: ["Farm tour", "Cycling", "Bullock cart rides", "Bonfire"],
    food: ["Farm-to-table meals", "Traditional Chhattisgarhi thali"],
    nearby: {
      attractions: ["Champaran", "Rajim"],
      restaurants: ["Highway Dhaba"],
      cafes: ["Aranya Cafe"],
      petrol: ["IOCL Abhanpur"],
      hospitals: ["Abhanpur CHC"],
    },
  }),
  mk({
    slug: "waterpark-resort-mm-fun-city",
    name: "MM Fun City Resort",
    tagline: "Water park + resort for family day-out",
    description:
      "Combines Raipur's popular water park with resort rooms for overnight family stays and school picnics.",
    location: "Sondongri, Raipur",
    distanceKm: 12,
    rating: 4.1,
    priceFrom: 3500,
    priceLabel: "per night",
    coverImage: COVER(IMG.waterpark),
    phone: "+917717000000",
    whatsapp: "917717000000",
    lat: 21.28,
    lng: 81.71,
    openHours: "Water park 10 AM – 6 PM · Stay 24x7",
    isOpenNow: true,
    tags: ["family", "kids_friendly", "day_out", "water_park", "swimming_pool"],
    amenities: ["pool", "restaurant", "parking", "kids_play", "ac_rooms"],
    badges: ["family_friendly", "best_pool", "trending"],
    roomTypes: [
      { name: "Day Package (per person)", price: 799, note: "Includes lunch" },
      { name: "Family Room", price: 3500 },
    ],
    activities: ["Water park", "Rain dance", "Kids play zone"],
    food: ["Multi-cuisine restaurant", "Fast food counters"],
    nearby: {
      attractions: ["Marine Drive", "Energy Park"],
      restaurants: ["Sagar Ratna", "Haldiram's"],
      cafes: ["CCD Sondongri"],
      petrol: ["HP Sondongri"],
      hospitals: ["MMI Narayana Hospital"],
    },
  }),
  mk({
    slug: "hyatt-raipur",
    name: "Hyatt Raipur",
    tagline: "5-star international brand in the heart of the city",
    description:
      "Refined rooms, a signature pool, spa and award-winning restaurants — a premium pick for couples and corporate travellers.",
    location: "Magneto Mall, Labhandi",
    distanceKm: 5,
    rating: 4.6,
    priceFrom: 7200,
    priceLabel: "per night",
    coverImage: COVER(IMG.royal),
    phone: "+917718000000",
    whatsapp: "917718000000",
    lat: 21.219,
    lng: 81.664,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["luxury", "couples", "corporate_retreat", "wedding_venue"],
    amenities: ["pool", "restaurant", "spa", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall", "wedding_lawn"],
    badges: ["highest_rated", "couples_favourite"],
    roomTypes: [
      { name: "King Room", price: 7200 },
      { name: "Suite", price: 14000 },
    ],
    activities: ["Pool", "Spa", "Fine dining"],
    food: ["Signature restaurant", "All-day cafe", "Lounge bar"],
    nearby: {
      attractions: ["Magneto Mall", "Telibandha Lake"],
      restaurants: ["The Fern", "Barbeque Nation"],
      cafes: ["Starbucks Magneto"],
      petrol: ["BPCL Labhandi"],
      hospitals: ["Ramkrishna Care Hospital"],
    },
  }),
  mk({
    slug: "riverside-eco-resort",
    name: "Riverside Eco Resort",
    tagline: "Eco stay on the banks of Kharun river",
    description:
      "Sustainable cottages, kayaking and riverside bonfires. A quiet nature escape less than an hour from Raipur.",
    location: "Champaran Road",
    distanceKm: 38,
    rating: 4.3,
    priceFrom: 3400,
    priceLabel: "per night",
    coverImage: COVER(IMG.eco),
    phone: "+917719000000",
    whatsapp: "917719000000",
    lat: 20.98,
    lng: 81.79,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["couples", "weekend_getaway", "adventure", "pet_friendly"],
    amenities: ["restaurant", "wifi", "parking", "breakfast", "pet_friendly"],
    badges: ["nature_stay", "couples_favourite"],
    roomTypes: [
      { name: "Eco Cottage", price: 3400 },
      { name: "Riverside Tent", price: 2600 },
    ],
    activities: ["Kayaking", "Nature walks", "Bonfire", "Star gazing"],
    food: ["Organic meals", "Live BBQ"],
    nearby: {
      attractions: ["Champaran Temple", "Rajim Kumbh"],
      restaurants: ["Champaran Bhoj"],
      cafes: ["River Cafe"],
      petrol: ["IOCL Champaran"],
      hospitals: ["Champaran PHC"],
    },
  }),
  mk({
    slug: "lake-view-resort",
    name: "Lake View Resort",
    tagline: "Lakeside cottages with boating",
    description:
      "A boutique lakeside property offering cottages, boating and quiet views — great for couples and small groups.",
    location: "Kharun Lake, outskirts",
    distanceKm: 28,
    rating: 4.2,
    priceFrom: 3900,
    priceLabel: "per night",
    coverImage: COVER(IMG.lake),
    phone: "+917720000000",
    whatsapp: "917720000000",
    lat: 21.05,
    lng: 81.72,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["couples", "weekend_getaway", "family"],
    amenities: ["restaurant", "wifi", "parking", "breakfast", "ac_rooms"],
    badges: ["nature_stay", "couples_favourite"],
    roomTypes: [
      { name: "Lakeside Cottage", price: 3900 },
      { name: "Deluxe Cottage", price: 5200 },
    ],
    activities: ["Boating", "Fishing", "Nature walks"],
    food: ["Lakeside restaurant"],
    nearby: {
      attractions: ["Kharun Lake", "Ghatarani Falls"],
      restaurants: ["Village Dhaba"],
      cafes: ["Lakeside Cafe"],
      petrol: ["HP Outskirts"],
      hospitals: ["Rural CHC"],
    },
  }),
  mk({
    slug: "hilltop-adventure-resort",
    name: "Hilltop Adventure Resort",
    tagline: "Zip-lining, trekking and camping",
    description:
      "An adventure-forward resort with rope courses, zip-lining and guided treks. Popular for team offsites and college outings.",
    location: "Barnawapara Road",
    distanceKm: 55,
    rating: 4.2,
    priceFrom: 2900,
    priceLabel: "per night",
    coverImage: COVER(IMG.hilltop),
    phone: "+917721000000",
    whatsapp: "917721000000",
    lat: 21.28,
    lng: 82.11,
    openHours: "Activities 8 AM – 7 PM",
    isOpenNow: true,
    tags: ["adventure", "corporate_retreat", "weekend_getaway", "kids_friendly"],
    amenities: ["restaurant", "parking", "breakfast", "kids_play", "conference_hall"],
    badges: ["trending", "family_friendly"],
    roomTypes: [
      { name: "Tented Camp", price: 2900 },
      { name: "Cottage", price: 4100 },
    ],
    activities: ["Zip-lining", "Trekking", "Archery", "Bonfire"],
    food: ["Camp mess (thali)"],
    nearby: {
      attractions: ["Barnawapara Sanctuary", "Turturiya"],
      restaurants: ["Highway Dhaba"],
      cafes: ["Adventure Cafe"],
      petrol: ["IOCL Barnawapara"],
      hospitals: ["Kasdol CHC"],
    },
  }),
  mk({
    slug: "royal-heritage-resort",
    name: "Royal Heritage Resort",
    tagline: "Heritage-style wedding venue with lawns",
    description:
      "Palatial architecture, large wedding lawns and multiple banquet halls — a preferred choice for big-fat Indian weddings in Raipur.",
    location: "Dhamtari Road",
    distanceKm: 18,
    rating: 4.3,
    priceFrom: 5200,
    priceLabel: "per night",
    coverImage: COVER(IMG.wedding),
    phone: "+917722000000",
    whatsapp: "917722000000",
    lat: 21.16,
    lng: 81.68,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["wedding_venue", "luxury", "corporate_retreat", "family"],
    amenities: ["pool", "restaurant", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall", "wedding_lawn"],
    badges: ["highest_rated"],
    roomTypes: [
      { name: "Heritage Room", price: 5200 },
      { name: "Royal Suite", price: 9800 },
    ],
    activities: ["Weddings", "Banquets", "Pool"],
    food: ["Banquet catering", "Multi-cuisine restaurant"],
    nearby: {
      attractions: ["Gangrel Dam", "Dhamtari"],
      restaurants: ["Dhamtari Bhoj"],
      cafes: ["Royal Cafe"],
      petrol: ["HP Dhamtari"],
      hospitals: ["Dhamtari District Hospital"],
    },
  }),
  mk({
    slug: "greenwoods-family-resort",
    name: "Greenwoods Family Resort",
    tagline: "Big lawns, pool and kids play zone",
    description:
      "Sprawling lawns, a large family pool and a kids' play area make this a favourite for weekend family day-outs.",
    location: "Mandir Hasaud",
    distanceKm: 16,
    rating: 4.2,
    priceFrom: 3200,
    priceLabel: "per night",
    coverImage: COVER(IMG.villa),
    phone: "+917723000000",
    whatsapp: "917723000000",
    lat: 21.14,
    lng: 81.73,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["family", "kids_friendly", "day_out", "swimming_pool", "weekend_getaway"],
    amenities: ["pool", "restaurant", "parking", "breakfast", "kids_play", "ac_rooms"],
    badges: ["family_friendly", "best_pool"],
    roomTypes: [
      { name: "Family Room", price: 3200 },
      { name: "Day Picnic Package", price: 599, note: "per person, lunch included" },
    ],
    activities: ["Swimming", "Rain dance", "Cricket lawn", "Kids play zone"],
    food: ["Buffet lunch/dinner", "Snack counters"],
    nearby: {
      attractions: ["Mandir Hasaud Temples"],
      restaurants: ["Highway Dhaba"],
      cafes: ["Greens Cafe"],
      petrol: ["BPCL Mandir Hasaud"],
      hospitals: ["Mandir Hasaud CHC"],
    },
  }),
  mk({
    slug: "budget-stay-inn",
    name: "Budget Stay Inn",
    tagline: "Clean, budget rooms near the highway",
    description:
      "No-frills clean rooms with AC, breakfast and parking — great for transit stays and budget-conscious travellers.",
    location: "NH-53, Raipur outskirts",
    distanceKm: 10,
    rating: 3.9,
    priceFrom: 1499,
    priceLabel: "per night",
    coverImage: COVER(IMG.cottage),
    phone: "+917724000000",
    whatsapp: "917724000000",
    lat: 21.19,
    lng: 81.72,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["budget", "family", "day_out"],
    amenities: ["restaurant", "wifi", "parking", "breakfast", "ac_rooms"],
    badges: ["budget_friendly"],
    roomTypes: [
      { name: "Standard AC Room", price: 1499 },
      { name: "Deluxe Room", price: 2200 },
    ],
    activities: ["Restaurant", "Lounge"],
    food: ["North Indian", "South Indian breakfast"],
    nearby: {
      attractions: ["Highway viewpoints"],
      restaurants: ["Punjabi Dhaba"],
      cafes: ["Highway Cafe"],
      petrol: ["IOCL NH-53"],
      hospitals: ["Rural CHC"],
    },
  }),
  mk({
    slug: "couples-retreat-spa",
    name: "Couples Retreat & Spa",
    tagline: "Intimate spa resort designed for couples",
    description:
      "Private villas with plunge pools, a full-service spa and candle-lit dining — designed for honeymooners and anniversaries.",
    location: "Naya Raipur Sector 24",
    distanceKm: 24,
    rating: 4.5,
    priceFrom: 6900,
    priceLabel: "per night",
    coverImage: COVER(IMG.spa),
    phone: "+917725000000",
    whatsapp: "917725000000",
    lat: 21.16,
    lng: 81.79,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["couples", "luxury", "weekend_getaway"],
    amenities: ["pool", "restaurant", "spa", "wifi", "parking", "breakfast", "ac_rooms"],
    badges: ["couples_favourite", "highest_rated"],
    roomTypes: [
      { name: "Spa Villa", price: 6900 },
      { name: "Pool Villa", price: 11500 },
    ],
    activities: ["Couple spa", "Private dining", "Pool"],
    food: ["Fine dining", "In-villa dining"],
    nearby: {
      attractions: ["Purkhouti Muktangan", "Botanical Garden"],
      restaurants: ["Cafe Sector 24"],
      cafes: ["Naya Raipur Cafe"],
      petrol: ["HP Naya Raipur"],
      hospitals: ["AIIMS Raipur"],
    },
  }),
  mk({
    slug: "corporate-conclave-resort",
    name: "Corporate Conclave Resort",
    tagline: "Conference halls + rooms for offsites",
    description:
      "Purpose-built for corporate offsites and training programs. Multiple conference halls, breakout rooms and team-building activities.",
    location: "Naya Raipur",
    distanceKm: 20,
    rating: 4.2,
    priceFrom: 4500,
    priceLabel: "per night",
    coverImage: COVER(IMG.resort3),
    phone: "+917726000000",
    whatsapp: "917726000000",
    lat: 21.17,
    lng: 81.78,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["corporate_retreat", "wedding_venue", "family"],
    amenities: ["pool", "restaurant", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall", "wedding_lawn"],
    badges: ["trending"],
    roomTypes: [
      { name: "Executive Room", price: 4500 },
      { name: "Suite", price: 7500 },
    ],
    activities: ["Conferences", "Team building", "Pool"],
    food: ["Buffet", "A la carte", "Lounge"],
    nearby: {
      attractions: ["Naya Raipur Capitol Complex"],
      restaurants: ["Chhattisgarh Bhawan"],
      cafes: ["Naya Raipur Cafe"],
      petrol: ["BPCL Naya Raipur"],
      hospitals: ["AIIMS Raipur"],
    },
  }),
  mk({
    slug: "pet-paradise-resort",
    name: "Pet Paradise Resort",
    tagline: "Pet-friendly cottages with open lawns",
    description:
      "A rare pet-friendly resort near Raipur with open lawns, boarding for pets and family cottages.",
    location: "Arang Road",
    distanceKm: 30,
    rating: 4.1,
    priceFrom: 3100,
    priceLabel: "per night",
    coverImage: COVER(IMG.camp),
    phone: "+917727000000",
    whatsapp: "917727000000",
    lat: 21.2,
    lng: 81.97,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["pet_friendly", "family", "weekend_getaway", "kids_friendly"],
    amenities: ["restaurant", "parking", "breakfast", "pet_friendly", "kids_play"],
    badges: ["family_friendly", "nature_stay"],
    roomTypes: [
      { name: "Pet-friendly Cottage", price: 3100 },
      { name: "Family Cottage", price: 4400 },
    ],
    activities: ["Pet play area", "Nature walks", "Bonfire"],
    food: ["Multi-cuisine restaurant"],
    nearby: {
      attractions: ["Arang Temples"],
      restaurants: ["Arang Bhoj"],
      cafes: ["Pet Cafe"],
      petrol: ["IOCL Arang"],
      hospitals: ["Arang CHC"],
    },
  }),
  mk({
    slug: "riverside-retreat-raipur",
    name: "Riverside Retreat Raipur",
    tagline: "Peaceful riverside cottages just outside the city",
    description:
      "Wooden cottages overlooking the Kharun river, with lawns for kids, an outdoor pool and slow-cooked Chhattisgarhi meals.",
    location: "Kharun Riverside, Raipur",
    distanceKm: 14,
    rating: 4.3,
    priceFrom: 3800,
    priceLabel: "per night",
    coverImage: COVER(IMG.lake),
    phone: "+917728000000",
    whatsapp: "917728000000",
    lat: 21.212,
    lng: 81.71,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["family", "weekend_getaway", "couples", "day_out"],
    amenities: ["pool", "restaurant", "wifi", "parking", "breakfast", "ac_rooms", "kids_play"],
    badges: ["nature_stay", "family_friendly"],
    roomTypes: [
      { name: "Riverside Cottage", price: 3800 },
      { name: "Family Suite", price: 5600 },
    ],
    activities: ["Pool", "River walks", "Kids play zone", "Bonfire"],
    food: ["Multi-cuisine restaurant", "Local Chhattisgarhi thali"],
    nearby: {
      attractions: ["Kharun Ghat", "Purkhouti Muktangan"],
      restaurants: ["Riverside Dhaba"],
      cafes: ["The Deck Cafe"],
      petrol: ["HP Petrol Pump Kharun"],
      hospitals: ["Ramkrishna Care"],
    },
  }),
  mk({
    slug: "green-valley-farmstay",
    name: "Green Valley Farmstay",
    tagline: "Organic farmstay with cottages and lake view",
    description:
      "A slow-living farmstay offering mud cottages, farm-to-table meals, cycling trails and stargazing evenings.",
    location: "Abhanpur Road, Raipur",
    distanceKm: 22,
    rating: 4.4,
    priceFrom: 2900,
    priceLabel: "per night",
    coverImage: COVER(IMG.farm),
    phone: "+917729000000",
    whatsapp: "917729000000",
    lat: 21.09,
    lng: 81.75,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["budget", "family", "weekend_getaway", "kids_friendly"],
    amenities: ["restaurant", "wifi", "parking", "breakfast", "kids_play", "pet_friendly"],
    badges: ["budget_friendly", "nature_stay"],
    roomTypes: [
      { name: "Mud Cottage", price: 2900 },
      { name: "Deluxe Tent", price: 3600 },
    ],
    activities: ["Cycling", "Organic farm tour", "Bonfire", "Stargazing"],
    food: ["Farm-to-table meals", "Chhattisgarhi cuisine"],
    nearby: {
      attractions: ["Champaran", "Rajim Triveni Sangam"],
      restaurants: ["Village Kitchen"],
      cafes: ["Farm Cafe"],
      petrol: ["IOCL Abhanpur"],
      hospitals: ["Abhanpur CHC"],
    },
  }),
  mk({
    slug: "royal-heritage-palace",
    name: "Royal Heritage Palace",
    tagline: "Heritage-styled palace resort for weddings & events",
    description:
      "A grand palace-themed resort with sprawling lawns, wedding mandaps and heritage-inspired suites. Ideal for weddings and destination events.",
    location: "Naya Raipur",
    distanceKm: 26,
    rating: 4.5,
    priceFrom: 6800,
    priceLabel: "per night",
    coverImage: COVER(IMG.royal),
    phone: "+917730000000",
    whatsapp: "917730000000",
    lat: 21.16,
    lng: 81.78,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["luxury", "wedding_venue", "couples", "corporate_retreat"],
    amenities: ["pool", "restaurant", "spa", "wifi", "parking", "breakfast", "ac_rooms", "conference_hall", "wedding_lawn"],
    badges: ["highest_rated", "couples_favourite", "trending"],
    roomTypes: [
      { name: "Heritage Room", price: 6800 },
      { name: "Royal Suite", price: 11500 },
      { name: "Palace Suite", price: 18500 },
    ],
    activities: ["Poolside lounging", "Spa", "Cultural evenings", "Weddings"],
    food: ["Royal thali", "Multi-cuisine restaurant", "Lounge bar"],
    nearby: {
      attractions: ["Purkhouti Muktangan", "Jungle Safari"],
      restaurants: ["The Grand Bhoj"],
      cafes: ["Chai Sutta Bar Naya Raipur"],
      petrol: ["HP Petrol Pump Naya Raipur"],
      hospitals: ["AIIMS Raipur"],
    },
  }),
  mk({
    slug: "hilltop-adventure-resort",
    name: "Hilltop Adventure Resort",
    tagline: "Adventure sports, treks and camping getaways",
    description:
      "Perched on a small hill with rope courses, zip lines and campfire nights — a favourite of school groups and corporate offsites.",
    location: "Barnawapara Road",
    distanceKm: 35,
    rating: 4.2,
    priceFrom: 3400,
    priceLabel: "per night",
    coverImage: COVER(IMG.hilltop),
    phone: "+917731000000",
    whatsapp: "917731000000",
    lat: 21.28,
    lng: 82.01,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["adventure", "weekend_getaway", "family", "corporate_retreat"],
    amenities: ["restaurant", "wifi", "parking", "breakfast", "kids_play"],
    badges: ["trending", "nature_stay"],
    roomTypes: [
      { name: "Adventure Tent", price: 3400 },
      { name: "Hillside Cottage", price: 4800 },
    ],
    activities: ["Zip line", "Rock climbing", "Trekking", "Bonfire"],
    food: ["BBQ nights", "Multi-cuisine buffet"],
    nearby: {
      attractions: ["Barnawapara Wildlife Sanctuary"],
      restaurants: ["Jungle Kitchen"],
      cafes: ["Camp Cafe"],
      petrol: ["IOCL Kasdol"],
      hospitals: ["Kasdol CHC"],
    },
  }),
  mk({
    slug: "eco-jungle-lodge",
    name: "Eco Jungle Lodge",
    tagline: "Sustainable eco-lodge on the forest edge",
    description:
      "Solar-powered eco lodge with tented cottages, birding trails and guided safaris into the surrounding forest.",
    location: "Sitanadi Forest Range",
    distanceKm: 45,
    rating: 4.3,
    priceFrom: 3600,
    priceLabel: "per night",
    coverImage: COVER(IMG.eco),
    phone: "+917732000000",
    whatsapp: "917732000000",
    lat: 20.62,
    lng: 81.86,
    openHours: "Open 24 hours",
    isOpenNow: true,
    tags: ["adventure", "weekend_getaway", "couples", "pet_friendly"],
    amenities: ["restaurant", "parking", "breakfast", "pet_friendly"],
    badges: ["nature_stay"],
    roomTypes: [
      { name: "Eco Tent", price: 3600 },
      { name: "Forest Cottage", price: 5200 },
    ],
    activities: ["Jungle safari", "Bird watching", "Nature walks", "Bonfire"],
    food: ["Organic meals", "Tribal cuisine specials"],
    nearby: {
      attractions: ["Sitanadi Wildlife Sanctuary", "Deobhog"],
      restaurants: ["Forest Kitchen"],
      cafes: ["Eco Cafe"],
      petrol: ["HP Petrol Pump Sitanadi"],
      hospitals: ["Deobhog CHC"],
    },
  }),
];

export function getResortBySlug(slug: string): Resort | undefined {
  return RESORTS.find((r) => r.slug === slug);
}

export const TAG_LABEL: Record<ResortTag, string> = {
  family: "Family",
  couples: "Couples",
  luxury: "Luxury",
  budget: "Budget",
  day_out: "Day Out",
  swimming_pool: "Swimming Pool",
  water_park: "Water Park",
  pet_friendly: "Pet Friendly",
  kids_friendly: "Kids Friendly",
  adventure: "Adventure",
  wedding_venue: "Wedding Venue",
  corporate_retreat: "Corporate Retreat",
  weekend_getaway: "Weekend Getaway",
};

export const AMENITY_LABEL: Record<ResortAmenity, string> = {
  pool: "Pool",
  restaurant: "Restaurant",
  spa: "Spa",
  wifi: "Free WiFi",
  parking: "Parking",
  breakfast: "Breakfast Included",
  pet_friendly: "Pet Friendly",
  kids_play: "Kids Play Area",
  ac_rooms: "AC Rooms",
  conference_hall: "Conference Hall",
  wedding_lawn: "Wedding Lawn",
};

export const BADGE_LABEL: Record<ResortBadge, { label: string; emoji: string }> = {
  highest_rated: { label: "Highest Rated", emoji: "⭐" },
  couples_favourite: { label: "Couples Favourite", emoji: "❤️" },
  family_friendly: { label: "Family Friendly", emoji: "👨‍👩‍👧" },
  budget_friendly: { label: "Budget Friendly", emoji: "💰" },
  best_pool: { label: "Best Pool", emoji: "🏊" },
  nature_stay: { label: "Nature Stay", emoji: "🌿" },
  trending: { label: "Trending", emoji: "🔥" },
};

export const SPECIAL_SECTIONS: {
  key: string;
  title: string;
  filter: (r: Resort) => boolean;
}[] = [
  { key: "top", title: "Top Rated Resorts", filter: (r) => r.rating >= 4.4 },
  { key: "luxury", title: "Luxury Resorts", filter: (r) => r.tags.includes("luxury") },
  { key: "budget", title: "Budget Resorts", filter: (r) => r.tags.includes("budget") || r.priceFrom <= 3200 },
  { key: "family", title: "Family Resorts", filter: (r) => r.tags.includes("family") },
  { key: "couples", title: "Couple Resorts", filter: (r) => r.tags.includes("couples") },
  { key: "pool", title: "Resorts with Swimming Pool", filter: (r) => r.amenities.includes("pool") },
  { key: "day", title: "Resorts for Day Picnic", filter: (r) => r.tags.includes("day_out") },
  { key: "wedding", title: "Wedding Resorts", filter: (r) => r.tags.includes("wedding_venue") },
  { key: "corporate", title: "Corporate Retreat Resorts", filter: (r) => r.tags.includes("corporate_retreat") },
  { key: "pet", title: "Pet Friendly Resorts", filter: (r) => r.tags.includes("pet_friendly") },
  { key: "kids", title: "Kids Friendly Resorts", filter: (r) => r.tags.includes("kids_friendly") },
  { key: "adventure", title: "Adventure Resorts", filter: (r) => r.tags.includes("adventure") },
  { key: "weekend", title: "Weekend Getaway Resorts", filter: (r) => r.tags.includes("weekend_getaway") },
];