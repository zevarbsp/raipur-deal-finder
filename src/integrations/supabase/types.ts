export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          area: string | null
          city: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          landmark: string | null
          lat: number | null
          line1: string
          line2: string | null
          lng: number | null
          phone: string
          pincode: string
          recipient_name: string
          state: string
          updated_at: string
          user_id: string
        }
        Insert: {
          area?: string | null
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
          lat?: number | null
          line1: string
          line2?: string | null
          lng?: number | null
          phone: string
          pincode: string
          recipient_name: string
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          area?: string | null
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
          lat?: number | null
          line1?: string
          line2?: string | null
          lng?: number | null
          phone?: string
          pincode?: string
          recipient_name?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      areas: {
        Row: {
          city: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          city?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_name: string
          body: string
          category: string | null
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          is_published: boolean
          published_at: string
          slug: string
          tags: string[]
          title: string
          updated_at: string
        }
        Insert: {
          author_name?: string
          body: string
          category?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_published?: boolean
          published_at?: string
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          body?: string
          category?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_published?: boolean
          published_at?: string
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
          vertical?: Database["public"]["Enums"]["vertical"]
        }
        Relationships: []
      }
      listings: {
        Row: {
          area_id: string | null
          category_id: string | null
          cover_image_url: string | null
          created_at: string
          currency: string
          deleted_at: string | null
          description: string | null
          facets: Json
          gallery: Json
          id: string
          is_demo: boolean
          is_featured: boolean
          is_published: boolean
          merchant_id: string
          original_price: number | null
          price: number | null
          price_unit: string | null
          rating_avg: number
          rating_count: number
          slug: string
          status: Database["public"]["Enums"]["merchant_status"]
          summary: string | null
          title: string
          type: Database["public"]["Enums"]["listing_type"]
          updated_at: string
          view_count: number
        }
        Insert: {
          area_id?: string | null
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          description?: string | null
          facets?: Json
          gallery?: Json
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          merchant_id: string
          original_price?: number | null
          price?: number | null
          price_unit?: string | null
          rating_avg?: number
          rating_count?: number
          slug: string
          status?: Database["public"]["Enums"]["merchant_status"]
          summary?: string | null
          title: string
          type: Database["public"]["Enums"]["listing_type"]
          updated_at?: string
          view_count?: number
        }
        Update: {
          area_id?: string | null
          category_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          description?: string | null
          facets?: Json
          gallery?: Json
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          merchant_id?: string
          original_price?: number | null
          price?: number | null
          price_unit?: string | null
          rating_avg?: number
          rating_count?: number
          slug?: string
          status?: Database["public"]["Enums"]["merchant_status"]
          summary?: string | null
          title?: string
          type?: Database["public"]["Enums"]["listing_type"]
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "listings_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          address: string | null
          area_id: string | null
          category_id: string | null
          city: string
          cover_image_url: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          email: string | null
          facets: Json
          id: string
          is_demo: boolean
          is_published: boolean
          is_verified: boolean
          lat: number | null
          lng: number | null
          logo_url: string | null
          name: string
          owner_user_id: string | null
          phone_e164: string | null
          plan_expires_at: string | null
          plan_id: string | null
          plan_started_at: string | null
          rating_avg: number
          rating_count: number
          slug: string
          status: Database["public"]["Enums"]["merchant_status"]
          tagline: string | null
          updated_at: string
          vertical: Database["public"]["Enums"]["vertical"]
          website: string | null
          whatsapp_e164: string | null
        }
        Insert: {
          address?: string | null
          area_id?: string | null
          category_id?: string | null
          city?: string
          cover_image_url?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          email?: string | null
          facets?: Json
          id?: string
          is_demo?: boolean
          is_published?: boolean
          is_verified?: boolean
          lat?: number | null
          lng?: number | null
          logo_url?: string | null
          name: string
          owner_user_id?: string | null
          phone_e164?: string | null
          plan_expires_at?: string | null
          plan_id?: string | null
          plan_started_at?: string | null
          rating_avg?: number
          rating_count?: number
          slug: string
          status?: Database["public"]["Enums"]["merchant_status"]
          tagline?: string | null
          updated_at?: string
          vertical?: Database["public"]["Enums"]["vertical"]
          website?: string | null
          whatsapp_e164?: string | null
        }
        Update: {
          address?: string | null
          area_id?: string | null
          category_id?: string | null
          city?: string
          cover_image_url?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          email?: string | null
          facets?: Json
          id?: string
          is_demo?: boolean
          is_published?: boolean
          is_verified?: boolean
          lat?: number | null
          lng?: number | null
          logo_url?: string | null
          name?: string
          owner_user_id?: string | null
          phone_e164?: string | null
          plan_expires_at?: string | null
          plan_id?: string | null
          plan_started_at?: string | null
          rating_avg?: number
          rating_count?: number
          slug?: string
          status?: Database["public"]["Enums"]["merchant_status"]
          tagline?: string | null
          updated_at?: string
          vertical?: Database["public"]["Enums"]["vertical"]
          website?: string | null
          whatsapp_e164?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchants_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchants_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchants_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_prefs: {
        Row: {
          email_marketing: boolean
          email_transactional: boolean
          locale: string
          push_offers: boolean
          push_updates: boolean
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        Insert: {
          email_marketing?: boolean
          email_transactional?: boolean
          locale?: string
          push_offers?: boolean
          push_updates?: boolean
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          email_marketing?: boolean
          email_transactional?: boolean
          locale?: string
          push_offers?: boolean
          push_updates?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          read_at: string | null
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      places: {
        Row: {
          accessibility: string | null
          address: string | null
          ai_generated_at: string | null
          average_budget: string | null
          best_time_to_visit: string | null
          category: string
          couple_friendly: boolean
          cover_image: string | null
          created_at: string
          description: string | null
          distance_km: number | null
          drone_allowed: boolean
          entry_fee: string | null
          family_friendly: boolean
          faqs: Json
          gallery: string[]
          google_maps_url: string | null
          highlights: string[]
          history: string | null
          id: string
          images: string[]
          is_published: boolean
          itinerary: Json | null
          kids_friendly: boolean
          lat: number | null
          lng: number | null
          meta_description: string | null
          meta_title: string | null
          name: string
          nearby_atm: string[]
          nearby_businesses: string[]
          nearby_cafes: string[]
          nearby_hospitals: string[]
          nearby_hotels: string[]
          nearby_petrol_pump: string[]
          nearby_restaurants: string[]
          nearby_shopping: string[]
          opening_hours: string | null
          parking_available: boolean
          pet_friendly: boolean
          photography_allowed: boolean
          popularity_score: number
          rating_avg: number
          recommended_duration: string | null
          safety_tips: string[]
          slug: string
          sort_order: number
          tags: string[]
          travel_guide_md: string | null
          travel_time: string | null
          travel_tips: string[]
          trip_type: string[]
          updated_at: string
          videos: Json
          view_count: number
          washroom_available: boolean
          weather_summary: string | null
        }
        Insert: {
          accessibility?: string | null
          address?: string | null
          ai_generated_at?: string | null
          average_budget?: string | null
          best_time_to_visit?: string | null
          category: string
          couple_friendly?: boolean
          cover_image?: string | null
          created_at?: string
          description?: string | null
          distance_km?: number | null
          drone_allowed?: boolean
          entry_fee?: string | null
          family_friendly?: boolean
          faqs?: Json
          gallery?: string[]
          google_maps_url?: string | null
          highlights?: string[]
          history?: string | null
          id?: string
          images?: string[]
          is_published?: boolean
          itinerary?: Json | null
          kids_friendly?: boolean
          lat?: number | null
          lng?: number | null
          meta_description?: string | null
          meta_title?: string | null
          name: string
          nearby_atm?: string[]
          nearby_businesses?: string[]
          nearby_cafes?: string[]
          nearby_hospitals?: string[]
          nearby_hotels?: string[]
          nearby_petrol_pump?: string[]
          nearby_restaurants?: string[]
          nearby_shopping?: string[]
          opening_hours?: string | null
          parking_available?: boolean
          pet_friendly?: boolean
          photography_allowed?: boolean
          popularity_score?: number
          rating_avg?: number
          recommended_duration?: string | null
          safety_tips?: string[]
          slug: string
          sort_order?: number
          tags?: string[]
          travel_guide_md?: string | null
          travel_time?: string | null
          travel_tips?: string[]
          trip_type?: string[]
          updated_at?: string
          videos?: Json
          view_count?: number
          washroom_available?: boolean
          weather_summary?: string | null
        }
        Update: {
          accessibility?: string | null
          address?: string | null
          ai_generated_at?: string | null
          average_budget?: string | null
          best_time_to_visit?: string | null
          category?: string
          couple_friendly?: boolean
          cover_image?: string | null
          created_at?: string
          description?: string | null
          distance_km?: number | null
          drone_allowed?: boolean
          entry_fee?: string | null
          family_friendly?: boolean
          faqs?: Json
          gallery?: string[]
          google_maps_url?: string | null
          highlights?: string[]
          history?: string | null
          id?: string
          images?: string[]
          is_published?: boolean
          itinerary?: Json | null
          kids_friendly?: boolean
          lat?: number | null
          lng?: number | null
          meta_description?: string | null
          meta_title?: string | null
          name?: string
          nearby_atm?: string[]
          nearby_businesses?: string[]
          nearby_cafes?: string[]
          nearby_hospitals?: string[]
          nearby_hotels?: string[]
          nearby_petrol_pump?: string[]
          nearby_restaurants?: string[]
          nearby_shopping?: string[]
          opening_hours?: string | null
          parking_available?: boolean
          pet_friendly?: boolean
          photography_allowed?: boolean
          popularity_score?: number
          rating_avg?: number
          recommended_duration?: string | null
          safety_tips?: string[]
          slug?: string
          sort_order?: number
          tags?: string[]
          travel_guide_md?: string | null
          travel_time?: string | null
          travel_tips?: string[]
          trip_type?: string[]
          updated_at?: string
          videos?: Json
          view_count?: number
          washroom_available?: boolean
          weather_summary?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          city?: string
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          city?: string
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_approved: boolean
          merchant_id: string
          rating: number
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_approved?: boolean
          merchant_id: string
          rating: number
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_approved?: boolean
          merchant_id?: string
          rating?: number
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_places: {
        Row: {
          created_at: string
          id: string
          place_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          place_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          place_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_places_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      sidebar_widgets: {
        Row: {
          config: Json
          created_at: string
          enabled: boolean
          id: string
          key: string
          position: number
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          key: string
          position?: number
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          key?: string
          position?: number
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          duration_days: number
          features: Json
          id: string
          is_active: boolean
          name: string
          price_inr: number
          slug: string
          sort: number
          tagline: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          duration_days?: number
          features?: Json
          id?: string
          is_active?: boolean
          name: string
          price_inr?: number
          slug: string
          sort?: number
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_days?: number
          features?: Json
          id?: string
          is_active?: boolean
          name?: string
          price_inr?: number
          slug?: string
          sort?: number
          tagline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      trip_plans: {
        Row: {
          alerts: Json
          cost: Json
          cover_image_url: string | null
          created_at: string
          destination: string | null
          id: string
          is_public: boolean
          itinerary: Json
          merchants_covered: Json
          params: Json
          places_covered: Json
          share_slug: string
          title: string
          trip_type: string
          updated_at: string
          user_id: string | null
          weather: Json | null
        }
        Insert: {
          alerts?: Json
          cost?: Json
          cover_image_url?: string | null
          created_at?: string
          destination?: string | null
          id?: string
          is_public?: boolean
          itinerary?: Json
          merchants_covered?: Json
          params?: Json
          places_covered?: Json
          share_slug?: string
          title: string
          trip_type: string
          updated_at?: string
          user_id?: string | null
          weather?: Json | null
        }
        Update: {
          alerts?: Json
          cost?: Json
          cover_image_url?: string | null
          created_at?: string
          destination?: string | null
          id?: string
          is_public?: boolean
          itinerary?: Json
          merchants_covered?: Json
          params?: Json
          places_covered?: Json
          share_slug?: string
          title?: string
          trip_type?: string
          updated_at?: string
          user_id?: string | null
          weather?: Json | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_applications: {
        Row: {
          admin_notes: string | null
          category_id: string | null
          created_at: string
          current_step: number
          id: string
          merchant_id: string | null
          owner_user_id: string
          payload: Json
          plan_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["application_status"]
          submitted_at: string | null
          updated_at: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Insert: {
          admin_notes?: string | null
          category_id?: string | null
          created_at?: string
          current_step?: number
          id?: string
          merchant_id?: string | null
          owner_user_id: string
          payload?: Json
          plan_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          submitted_at?: string | null
          updated_at?: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Update: {
          admin_notes?: string | null
          category_id?: string | null
          created_at?: string
          current_step?: number
          id?: string
          merchant_id?: string | null
          owner_user_id?: string
          payload?: Json
          plan_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          submitted_at?: string | null
          updated_at?: string
          vertical?: Database["public"]["Enums"]["vertical"]
        }
        Relationships: [
          {
            foreignKeyName: "vendor_applications_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_applications_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_applications_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_documents: {
        Row: {
          application_id: string
          created_at: string
          file_path: string | null
          id: string
          kind: Database["public"]["Enums"]["vendor_doc_kind"]
          mime: string | null
          number: string | null
          size_bytes: number | null
          status: Database["public"]["Enums"]["merchant_status"]
          updated_at: string
        }
        Insert: {
          application_id: string
          created_at?: string
          file_path?: string | null
          id?: string
          kind: Database["public"]["Enums"]["vendor_doc_kind"]
          mime?: string | null
          number?: string | null
          size_bytes?: number | null
          status?: Database["public"]["Enums"]["merchant_status"]
          updated_at?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          file_path?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["vendor_doc_kind"]
          mime?: string | null
          number?: string | null
          size_bytes?: number | null
          status?: Database["public"]["Enums"]["merchant_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_documents_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "vendor_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      app_role:
        | "customer"
        | "vendor_owner"
        | "vendor_staff"
        | "delivery"
        | "city_admin"
        | "super_admin"
        | "moderator"
        | "content_manager"
        | "marketing_manager"
        | "seo_manager"
        | "vendor_manager"
        | "support"
      application_status:
        | "draft"
        | "submitted"
        | "in_review"
        | "approved"
        | "rejected"
      listing_type:
        | "product"
        | "service"
        | "property"
        | "rental"
        | "classified"
        | "job"
        | "event"
        | "menu_item"
      merchant_status: "pending" | "approved" | "rejected" | "suspended"
      vendor_doc_kind:
        | "gst"
        | "pan"
        | "aadhaar"
        | "license"
        | "fssai"
        | "rera"
        | "trade_license"
        | "other"
      vertical:
        | "shops"
        | "restaurants"
        | "services"
        | "jobs"
        | "events"
        | "property"
        | "rentals"
        | "buy_sell"
        | "offers"
        | "marketplace"
        | "classifieds"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "customer",
        "vendor_owner",
        "vendor_staff",
        "delivery",
        "city_admin",
        "super_admin",
        "moderator",
        "content_manager",
        "marketing_manager",
        "seo_manager",
        "vendor_manager",
        "support",
      ],
      application_status: [
        "draft",
        "submitted",
        "in_review",
        "approved",
        "rejected",
      ],
      listing_type: [
        "product",
        "service",
        "property",
        "rental",
        "classified",
        "job",
        "event",
        "menu_item",
      ],
      merchant_status: ["pending", "approved", "rejected", "suspended"],
      vendor_doc_kind: [
        "gst",
        "pan",
        "aadhaar",
        "license",
        "fssai",
        "rera",
        "trade_license",
        "other",
      ],
      vertical: [
        "shops",
        "restaurants",
        "services",
        "jobs",
        "events",
        "property",
        "rentals",
        "buy_sell",
        "offers",
        "marketplace",
        "classifieds",
      ],
    },
  },
} as const
