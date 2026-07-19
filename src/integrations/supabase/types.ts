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
      admin_activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          diff: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          ip: unknown
          summary: string | null
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          diff?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip?: unknown
          summary?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          diff?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip?: unknown
          summary?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      ai_conversation_logs: {
        Row: {
          created_at: string
          id: string
          latency_ms: number | null
          messages: Json | null
          mode: string | null
          query: string | null
          response: string | null
          session_id: string | null
          tokens_in: number | null
          tokens_out: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          latency_ms?: number | null
          messages?: Json | null
          mode?: string | null
          query?: string | null
          response?: string | null
          session_id?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          latency_ms?: number | null
          messages?: Json | null
          mode?: string | null
          query?: string | null
          response?: string | null
          session_id?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      ai_prompts: {
        Row: {
          active: boolean
          content: string
          created_at: string
          created_by: string | null
          id: string
          key: string
          notes: string | null
          version: number
        }
        Insert: {
          active?: boolean
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          key: string
          notes?: string | null
          version?: number
        }
        Update: {
          active?: boolean
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          key?: string
          notes?: string | null
          version?: number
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
      banners: {
        Row: {
          created_at: string
          cta_label: string | null
          deleted_at: string | null
          enabled: boolean
          end_at: string | null
          id: string
          image_url: string | null
          placement: string
          position: number
          start_at: string | null
          subtitle: string | null
          target_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          cta_label?: string | null
          deleted_at?: string | null
          enabled?: boolean
          end_at?: string | null
          id?: string
          image_url?: string | null
          placement?: string
          position?: number
          start_at?: string | null
          subtitle?: string | null
          target_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cta_label?: string | null
          deleted_at?: string | null
          enabled?: boolean
          end_at?: string | null
          id?: string
          image_url?: string | null
          placement?: string
          position?: number
          start_at?: string | null
          subtitle?: string | null
          target_url?: string | null
          title?: string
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
      coupons: {
        Row: {
          code: string
          created_at: string
          deleted_at: string | null
          discount_type: string
          discount_value: number
          enabled: boolean
          expires_at: string | null
          id: string
          min_order: number | null
          scope: Json
          starts_at: string | null
          updated_at: string
          usage_limit: number | null
          used_count: number
        }
        Insert: {
          code: string
          created_at?: string
          deleted_at?: string | null
          discount_type?: string
          discount_value?: number
          enabled?: boolean
          expires_at?: string | null
          id?: string
          min_order?: number | null
          scope?: Json
          starts_at?: string | null
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          deleted_at?: string | null
          discount_type?: string
          discount_value?: number
          enabled?: boolean
          expires_at?: string | null
          id?: string
          min_order?: number | null
          scope?: Json
          starts_at?: string | null
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Relationships: []
      }
      export_jobs: {
        Row: {
          created_at: string
          created_by: string | null
          entity: string
          file_url: string | null
          finished_at: string | null
          format: string
          id: string
          status: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          entity: string
          file_url?: string | null
          finished_at?: string | null
          format?: string
          id?: string
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity?: string
          file_url?: string | null
          finished_at?: string | null
          format?: string
          id?: string
          status?: string
        }
        Relationships: []
      }
      homepage_sections: {
        Row: {
          background: string | null
          created_at: string
          cta_label: string | null
          cta_url: string | null
          deleted_at: string | null
          enabled: boolean
          filters: Json
          id: string
          item_limit: number
          key: string
          layout: string
          manual_items: Json
          position: number
          sort_by: string | null
          source: string
          subtitle: string | null
          title: string | null
          updated_at: string
          visible_desktop: boolean
          visible_mobile: boolean
        }
        Insert: {
          background?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          deleted_at?: string | null
          enabled?: boolean
          filters?: Json
          id?: string
          item_limit?: number
          key: string
          layout?: string
          manual_items?: Json
          position?: number
          sort_by?: string | null
          source?: string
          subtitle?: string | null
          title?: string | null
          updated_at?: string
          visible_desktop?: boolean
          visible_mobile?: boolean
        }
        Update: {
          background?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          deleted_at?: string | null
          enabled?: boolean
          filters?: Json
          id?: string
          item_limit?: number
          key?: string
          layout?: string
          manual_items?: Json
          position?: number
          sort_by?: string | null
          source?: string
          subtitle?: string | null
          title?: string | null
          updated_at?: string
          visible_desktop?: boolean
          visible_mobile?: boolean
        }
        Relationships: []
      }
      import_jobs: {
        Row: {
          created_at: string
          created_by: string | null
          entity: string
          errors: Json | null
          filename: string | null
          finished_at: string | null
          id: string
          processed: number | null
          status: string
          total: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          entity: string
          errors?: Json | null
          filename?: string | null
          finished_at?: string | null
          id?: string
          processed?: number | null
          status?: string
          total?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity?: string
          errors?: Json | null
          filename?: string | null
          finished_at?: string | null
          id?: string
          processed?: number | null
          status?: string
          total?: number | null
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
      media_assets: {
        Row: {
          alt: string | null
          bucket: string
          created_at: string
          deleted_at: string | null
          folder_id: string | null
          height: number | null
          id: string
          mime: string | null
          path: string
          size_bytes: number | null
          uploaded_by: string | null
          url: string | null
          width: number | null
        }
        Insert: {
          alt?: string | null
          bucket?: string
          created_at?: string
          deleted_at?: string | null
          folder_id?: string | null
          height?: number | null
          id?: string
          mime?: string | null
          path: string
          size_bytes?: number | null
          uploaded_by?: string | null
          url?: string | null
          width?: number | null
        }
        Update: {
          alt?: string | null
          bucket?: string
          created_at?: string
          deleted_at?: string | null
          folder_id?: string | null
          height?: number | null
          id?: string
          mime?: string | null
          path?: string
          size_bytes?: number | null
          uploaded_by?: string | null
          url?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      media_folders: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "media_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          id: string
          items: Json
          location: string
          updated_at: string
        }
        Insert: {
          id?: string
          items?: Json
          location: string
          updated_at?: string
        }
        Update: {
          id?: string
          items?: Json
          location?: string
          updated_at?: string
        }
        Relationships: []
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
      notifications_outbox: {
        Row: {
          audience: Json
          body: string | null
          channel: string
          created_at: string
          created_by: string | null
          error: string | null
          id: string
          payload: Json
          scheduled_at: string | null
          sent_at: string | null
          status: string
          subject: string | null
        }
        Insert: {
          audience?: Json
          body?: string | null
          channel: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          payload?: Json
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
        }
        Update: {
          audience?: Json
          body?: string | null
          channel?: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          payload?: Json
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
        }
        Relationships: []
      }
      offers: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          discount: string | null
          enabled: boolean
          ends_at: string | null
          featured: boolean
          id: string
          image_url: string | null
          merchant_id: string | null
          starts_at: string | null
          terms: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          discount?: string | null
          enabled?: boolean
          ends_at?: string | null
          featured?: boolean
          id?: string
          image_url?: string | null
          merchant_id?: string | null
          starts_at?: string | null
          terms?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          discount?: string | null
          enabled?: boolean
          ends_at?: string | null
          featured?: boolean
          id?: string
          image_url?: string | null
          merchant_id?: string | null
          starts_at?: string | null
          terms?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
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
      popular_searches: {
        Row: {
          hits: number
          id: string
          last_searched_at: string
          query: string
        }
        Insert: {
          hits?: number
          id?: string
          last_searched_at?: string
          query: string
        }
        Update: {
          hits?: number
          id?: string
          last_searched_at?: string
          query?: string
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
      redirects: {
        Row: {
          created_at: string
          enabled: boolean
          from_path: string
          id: string
          status_code: number
          to_path: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          from_path: string
          id?: string
          status_code?: number
          to_path: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          from_path?: string
          id?: string
          status_code?: number
          to_path?: string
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
      saved_views: {
        Row: {
          created_at: string
          entity: string
          filters: Json
          id: string
          is_default: boolean
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entity: string
          filters?: Json
          id?: string
          is_default?: boolean
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity?: string
          filters?: Json
          id?: string
          is_default?: boolean
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      search_blocked_terms: {
        Row: {
          created_at: string
          id: string
          term: string
        }
        Insert: {
          created_at?: string
          id?: string
          term: string
        }
        Update: {
          created_at?: string
          id?: string
          term?: string
        }
        Relationships: []
      }
      search_synonyms: {
        Row: {
          created_at: string
          id: string
          synonyms: string[]
          term: string
        }
        Insert: {
          created_at?: string
          id?: string
          synonyms?: string[]
          term: string
        }
        Update: {
          created_at?: string
          id?: string
          synonyms?: string[]
          term?: string
        }
        Relationships: []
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
      site_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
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
      is_admin: { Args: { _uid: string }; Returns: boolean }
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
