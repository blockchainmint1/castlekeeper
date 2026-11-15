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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      helper_messages: {
        Row: {
          content: string
          created_at: string
          home_id: string
          id: string
          image_path: string | null
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          home_id: string
          id?: string
          image_path?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          home_id?: string
          id?: string
          image_path?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "helper_messages_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      hme_links: {
        Row: {
          created_at: string
          miner_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          miner_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          miner_id?: string
          user_id?: string
        }
        Relationships: []
      }
      home_items: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          details: string | null
          home_id: string
          id: string
          included: boolean
          manufactured: string | null
          model: string | null
          name: string
          serial: string | null
          specs: string | null
          user_id: string
        }
        Insert: {
          brand?: string | null
          category: string
          created_at?: string
          details?: string | null
          home_id: string
          id?: string
          included?: boolean
          manufactured?: string | null
          model?: string | null
          name: string
          serial?: string | null
          specs?: string | null
          user_id?: string
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          details?: string | null
          home_id?: string
          id?: string
          included?: boolean
          manufactured?: string | null
          model?: string | null
          name?: string
          serial?: string | null
          specs?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_items_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      homes: {
        Row: {
          address: string
          created_at: string
          id: string
          profile: Json
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          profile?: Json
          user_id?: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          profile?: Json
          user_id?: string
        }
        Relationships: []
      }
      log_entries: {
        Row: {
          created_at: string
          home_id: string
          id: string
          notes: string | null
          performed_by: string | null
          performed_on: string
          task_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          home_id: string
          id?: string
          notes?: string | null
          performed_by?: string | null
          performed_on?: string
          task_id?: string | null
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          home_id?: string
          id?: string
          notes?: string | null
          performed_by?: string | null
          performed_on?: string
          task_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "log_entries_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "log_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      log_media: {
        Row: {
          created_at: string
          entry_id: string
          id: string
          mime: string
          path: string
          sha256: string
          size_bytes: number
          user_id: string
        }
        Insert: {
          created_at?: string
          entry_id: string
          id?: string
          mime: string
          path: string
          sha256: string
          size_bytes: number
          user_id?: string
        }
        Update: {
          created_at?: string
          entry_id?: string
          id?: string
          mime?: string
          path?: string
          sha256?: string
          size_bytes?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "log_media_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "log_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      sso_nonces: {
        Row: {
          nonce: string
          used_at: string
        }
        Insert: {
          nonce: string
          used_at?: string
        }
        Update: {
          nonce?: string
          used_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          created_at: string
          description: string | null
          diy: boolean
          est_minutes: number | null
          frequency_months: number
          home_id: string
          id: string
          item_name: string | null
          last_done: string | null
          next_due: string
          priority: string
          season: string | null
          title: string
          user_id: string
          warranty_critical: boolean
        }
        Insert: {
          created_at?: string
          description?: string | null
          diy?: boolean
          est_minutes?: number | null
          frequency_months?: number
          home_id: string
          id?: string
          item_name?: string | null
          last_done?: string | null
          next_due?: string
          priority?: string
          season?: string | null
          title: string
          user_id?: string
          warranty_critical?: boolean
        }
        Update: {
          created_at?: string
          description?: string | null
          diy?: boolean
          est_minutes?: number | null
          frequency_months?: number
          home_id?: string
          id?: string
          item_name?: string | null
          last_done?: string | null
          next_due?: string
          priority?: string
          season?: string | null
          title?: string
          user_id?: string
          warranty_critical?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "tasks_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
