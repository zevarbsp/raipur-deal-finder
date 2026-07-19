import type { z } from "zod";

export type DirectoryGroup = {
  slug: string;
  title: string;
  description: string;
  filter: {
    vertical?:
      | "shops"
      | "restaurants"
      | "services"
      | "property"
      | "rentals"
      | "marketplace"
      | "classifieds"
      | "jobs"
      | "events";
    verticals?: DirectoryGroup["filter"]["vertical"][];
    categories?: string[];
    namePattern?: string;
  };
};

export const DIRECTORY_GROUPS: DirectoryGroup[] = [
  {
    slug: "all",
    title: "All Businesses",
    description:
      "Every verified business, service and merchant listed on Raipur Deal.",
    filter: {},
  },
  {
    slug: "beauty",
    title: "Beauty & Makeup",
    description: "Salons, bridal makeup artists, spas, nail studios and more.",
    filter: { categories: ["salons", "spas", "salon-at-home", "beauty"] },
  },
  {
    slug: "schools",
    title: "Schools",
    description: "Schools, playgroups and primary institutions in Raipur.",
    filter: { namePattern: "school" },
  },
  {
    slug: "coaching",
    title: "Coaching Centers",
    description: "Test prep, tuition and skill coaching institutes.",
    filter: { categories: ["tutors"], namePattern: "coaching" },
  },
  {
    slug: "colleges",
    title: "Colleges",
    description: "Undergraduate colleges and universities.",
    filter: { namePattern: "college" },
  },
  {
    slug: "restaurants",
    title: "Restaurants",
    description: "Cafés, restaurants, bakeries and takeaways.",
    filter: {
      verticals: ["restaurants"],
      categories: ["restaurants", "cafes", "sweets", "fast-food"],
    },
  },
  {
    slug: "hotels",
    title: "Hotels & Resorts",
    description: "Hotels, resorts, guest houses and PGs.",
    filter: { categories: ["hotels"] },
  },
  {
    slug: "hospitals",
    title: "Hospitals & Doctors",
    description: "Hospitals, clinics, doctors and diagnostic centers.",
    filter: { namePattern: "hospital" },
  },
  {
    slug: "property",
    title: "Property",
    description: "Builders, brokers and property dealers.",
    filter: { vertical: "property" },
  },
  {
    slug: "shopping",
    title: "Shopping",
    description: "Retail shops, boutiques and shopping destinations.",
    filter: { verticals: ["shops", "marketplace"] },
  },
  {
    slug: "services",
    title: "Services",
    description: "Home services, professionals and everyday help.",
    filter: { vertical: "services" },
  },
  {
    slug: "automobile",
    title: "Automobile",
    description: "Car dealers, bike showrooms, garages and rentals.",
    filter: { namePattern: "auto" },
  },
  {
    slug: "jobs",
    title: "Jobs",
    description: "Local recruiters and hiring companies.",
    filter: { vertical: "jobs" },
  },
  {
    slug: "events",
    title: "Events",
    description: "Event planners, decorators and organizers.",
    filter: { vertical: "events" },
  },
];

export function getDirectoryGroup(slug: string): DirectoryGroup | undefined {
  return DIRECTORY_GROUPS.find((g) => g.slug === slug);
}

// Silence unused import warning from schema-only re-exports if any
export type _z = z.ZodTypeAny;