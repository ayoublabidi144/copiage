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
      ai_control: {
        Row: {
          id: number
          operating_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          operating_mode?: string
          updated_at?: string
        }
        Update: {
          id?: number
          operating_mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_key_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          key_id: string | null
          key_name: string | null
          message: string | null
          provider_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          key_id?: string | null
          key_name?: string | null
          message?: string | null
          provider_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          key_id?: string | null
          key_name?: string | null
          message?: string | null
          provider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_key_events_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "ai_provider_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_key_events_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ai_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_provider_keys: {
        Row: {
          created_at: string
          enabled: boolean
          encrypted_key: string
          id: string
          last_error: string | null
          last_used_at: string | null
          name: string
          provider_id: string
          requests_count: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          encrypted_key: string
          id?: string
          last_error?: string | null
          last_used_at?: string | null
          name: string
          provider_id: string
          requests_count?: number
          status?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          encrypted_key?: string
          id?: string
          last_error?: string | null
          last_used_at?: string | null
          name?: string
          provider_id?: string
          requests_count?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_provider_keys_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ai_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_providers: {
        Row: {
          default_model: string
          display_name: string
          enabled: boolean
          id: string
          priority: number
          requests_count: number
        }
        ComputedFields: never
        Insert: {
          default_model: string
          display_name: string
          enabled?: boolean
          id: string
          priority: number
          requests_count?: number
        }
        Update: {
          default_model?: string
          display_name?: string
          enabled?: boolean
          id?: string
          priority?: number
          requests_count?: number
        }
        Relationships: []
      }
      ai_settings: {
        Row: {
          gemini_api_key: string | null
          id: number
          last_status: string | null
          model_order: string[] | null
          preferred_model: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          gemini_api_key?: string | null
          id: number
          last_status?: string | null
          model_order?: string[] | null
          preferred_model?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          gemini_api_key?: string | null
          id?: number
          last_status?: string | null
          model_order?: string[] | null
          preferred_model?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      answer_cache: {
        Row: {
          answer: string
          cache_key: string
          created_at: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          cache_key: string
          created_at?: string
          subject: string
        }
        Update: {
          answer?: string
          cache_key?: string
          created_at?: string
          subject?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          favorite: boolean
          id: string
          last_message_preview: string
          pinned: boolean
          source: string
          subject: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          favorite?: boolean
          id?: string
          last_message_preview?: string
          pinned?: boolean
          source?: string
          subject: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          favorite?: boolean
          id?: string
          last_message_preview?: string
          pinned?: boolean
          source?: string
          subject?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          images: string[] | null
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          images?: string[] | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          images?: string[] | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          chat_enabled: boolean
          disabled_subjects: string[]
          hero_description: string | null
          hero_title: string | null
          id: number
          maintenance: boolean
          maintenance_message: string
          site_name: string
          subject_labels: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chat_enabled?: boolean
          disabled_subjects?: string[]
          hero_description?: string | null
          hero_title?: string | null
          id?: number
          maintenance?: boolean
          maintenance_message?: string
          site_name?: string
          subject_labels?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          chat_enabled?: boolean
          disabled_subjects?: string[]
          hero_description?: string | null
          hero_title?: string | null
          id?: number
          maintenance?: boolean
          maintenance_message?: string
          site_name?: string
          subject_labels?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      telegram_runtime: {
        Row: {
          id: number
          locked_until: string
          next_offset: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          locked_until?: string
          next_offset?: number
        }
        Update: {
          id?: number
          locked_until?: string
          next_offset?: number
        }
        Relationships: []
      }
      telegram_updates: {
        Row: {
          created_at: string
          status: string
          update_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          status?: string
          update_id: number
        }
        Update: {
          created_at?: string
          status?: string
          update_id?: number
        }
        Relationships: []
      }
      telegram_users: {
        Row: {
          conversation_id: string | null
          link_expires_at: string | null
          link_hash: string | null
          linked: boolean
          subject: string
          telegram_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id?: string | null
          link_expires_at?: string | null
          link_hash?: string | null
          linked?: boolean
          subject?: string
          telegram_id: number
          user_id: string
        }
        Update: {
          conversation_id?: string | null
          link_expires_at?: string | null
          link_hash?: string | null
          linked?: boolean
          subject?: string
          telegram_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_users_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      record_ai_attempt: {
        Args: { p_key_id: string; p_provider_id: string }
        Returns: undefined
      }
      telegram_claim_tick: { Args: Record<PropertyKey, never>; Returns: number }
      telegram_redeem_link: {
        Args: { p_hash: string; p_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
