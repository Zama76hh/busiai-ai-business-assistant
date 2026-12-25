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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      business_types: {
        Row: {
          item_noun: string
          name: string
          name_zu: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          item_noun: string
          name: string
          name_zu: string
          slug: string
          sort_order?: number
        }
        Update: {
          item_noun?: string
          name?: string
          name_zu?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      businesses: {
        Row: {
          after_hours_messages: number
          ai_enabled: boolean
          ai_language: string
          business_type: string | null
          created_at: string
          id: string
          is_open: boolean
          location: string | null
          name: string
          onboarded_at: string | null
          owner_id: string
          owner_name: string | null
          payshap_id: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          replies_limit: number | null
          replies_used: number
          slug: string | null
          street_address: string | null
          subscription_expiry: string | null
          subscription_status: string
          town_city: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          after_hours_messages?: number
          ai_enabled?: boolean
          ai_language?: string
          business_type?: string | null
          created_at?: string
          id?: string
          is_open?: boolean
          location?: string | null
          name?: string
          onboarded_at?: string | null
          owner_id: string
          owner_name?: string | null
          payshap_id?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          replies_limit?: number | null
          replies_used?: number
          slug?: string | null
          street_address?: string | null
          subscription_expiry?: string | null
          subscription_status?: string
          town_city?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          after_hours_messages?: number
          ai_enabled?: boolean
          ai_language?: string
          business_type?: string | null
          created_at?: string
          id?: string
          is_open?: boolean
          location?: string | null
          name?: string
          onboarded_at?: string | null
          owner_id?: string
          owner_name?: string | null
          payshap_id?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          replies_limit?: number | null
          replies_used?: number
          slug?: string | null
          street_address?: string | null
          subscription_expiry?: string | null
          subscription_status?: string
          town_city?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_business_type_fkey"
            columns: ["business_type"]
            isOneToOne: false
            referencedRelation: "business_types"
            referencedColumns: ["slug"]
          },
        ]
      }
      chat_messages: {
        Row: {
          body: string
          business_id: string
          created_at: string
          id: string
          lang: string | null
          sender: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          business_id: string
          created_at?: string
          id?: string
          lang?: string | null
          sender: string
          thread_id: string
        }
        Update: {
          body?: string
          business_id?: string
          created_at?: string
          id?: string
          lang?: string | null
          sender?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          access_token: string
          business_id: string
          created_at: string
          customer_name: string | null
          id: string
          lang: string
          last_message_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          business_id: string
          created_at?: string
          customer_name?: string | null
          id?: string
          lang?: string
          last_message_at?: string
        }
        Update: {
          access_token?: string
          business_id?: string
          created_at?: string
          customer_name?: string | null
          id?: string
          lang?: string
          last_message_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_threads_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          available: boolean
          business_id: string
          created_at: string
          detail: string | null
          id: string
          name: string
          price_zar: number
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          business_id: string
          created_at?: string
          detail?: string | null
          id?: string
          name: string
          price_zar?: number
        }
        Update: {
          available?: boolean
          business_id?: string
          created_at?: string
          detail?: string | null
          id?: string
          name?: string
          price_zar?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          business_id: string
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          id: string
          items: string
          paid: boolean
          payment_method: string
          receipt_no: number
          status: string
          total_zar: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          items: string
          paid?: boolean
          payment_method?: string
          receipt_no?: number
          status?: string
          total_zar?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          items?: string
          paid?: boolean
          payment_method?: string
          receipt_no?: number
          status?: string
          total_zar?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          approved_at: string | null
          business_id: string
          created_at: string
          id: string
          ozow_transaction_id: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          proof_path: string | null
          status: string
          transaction_reference: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          business_id: string
          created_at?: string
          id?: string
          ozow_transaction_id?: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          proof_path?: string | null
          status?: string
          transaction_reference: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          business_id?: string
          created_at?: string
          id?: string
          ozow_transaction_id?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          proof_path?: string | null
          status?: string
          transaction_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          menu_items_limit: number | null
          name: string
          paystack_product: string | null
          price_zar: number
          replies_limit: number | null
          staff_logins: number
          tier: Database["public"]["Enums"]["plan_tier"]
          whatsapp_numbers: number
        }
        ComputedFields: never
        Insert: {
          menu_items_limit?: number | null
          name: string
          paystack_product?: string | null
          price_zar: number
          replies_limit?: number | null
          staff_logins?: number
          tier: Database["public"]["Enums"]["plan_tier"]
          whatsapp_numbers: number
        }
        Update: {
          menu_items_limit?: number | null
          name?: string
          paystack_product?: string | null
          price_zar?: number
          replies_limit?: number | null
          staff_logins?: number
          tier?: Database["public"]["Enums"]["plan_tier"]
          whatsapp_numbers?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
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
      make_shop_slug: { Args: { _id: string; _name: string }; Returns: string }
      review_payment: {
        Args: { _approve: boolean; _payment_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      plan_tier: "free" | "hustler" | "growth" | "empire"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "user"],
      plan_tier: ["free", "hustler", "growth", "empire"],
    },
  },
} as const
