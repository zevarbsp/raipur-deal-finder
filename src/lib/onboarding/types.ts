import type { Database } from "@/integrations/supabase/types";
import type { DayKey, DocKind, Vertical } from "./config";

export type ApplicationRow = Database["public"]["Tables"]["vendor_applications"]["Row"];
export type PlanRow = Database["public"]["Tables"]["subscription_plans"]["Row"];
export type DocumentRow = Database["public"]["Tables"]["vendor_documents"]["Row"];

export interface HoursValue {
  closed?: boolean;
  open?: string;   // "09:00"
  close?: string;  // "22:00"
}

export interface GalleryItem {
  path: string;   // storage path in merchant-media
  url: string;    // signed URL
}

// Kept as a permissive JSON shape — TanStack's server-fn serializer rejects
// `unknown` fields, so consumers cast to this via `as OnboardingPayload`.
export type OnboardingPayload = {
  category?: {
    vertical: Vertical;
    category_id: string;
    category_slug: string;
    category_name: string;
  };
  business?: {
    name: string;
    tagline?: string;
    description?: string;
    // vertical-specific bag; treated as JSON at the boundary
    facets?: Record<string, string | number | boolean | null>;
  };
  owner?: {
    full_name: string;
    designation?: string;
    phone_e164: string;
    email?: string;
    whatsapp_e164?: string;
  };
  address?: {
    line1: string;
    line2?: string;
    area_id: string;
    area_slug: string;
    area_name: string;
    city: string;
    pincode: string;
  };
  location?: {
    lat: number;
    lng: number;
    formatted_address?: string;
  };
  hours?: Partial<Record<DayKey, HoursValue>>;
  gallery?: GalleryItem[];
  documents?: { kind: DocKind; number?: string; file_path?: string }[];
  plan_slug?: string;
};

export type Application = Omit<ApplicationRow, "payload"> & {
  payload: OnboardingPayload;
};