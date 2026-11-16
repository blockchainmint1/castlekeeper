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
      billing_settings: {
        Row: {
          free_txc: number
          home_month_usd: number
          id: number
          low_balance_txc: number
          markup: number
          txc_usd_rate: number
          updated_at: string
        }
        Insert: {
          free_txc?: number
          home_month_usd?: number
          id?: number
          low_balance_txc?: number
          markup?: number
          txc_usd_rate?: number
          updated_at?: string
        }
        Update: {
          free_txc?: number
          home_month_usd?: number
          id?: number
          low_balance_txc?: number
          markup?: number
          txc_usd_rate?: number
          updated_at?: string
        }
        Relationships: []
      }
      card_purchases: {
        Row: {
          created_at: string
          environment: string
          error: string | null
          id: string
          locked_rate: number
          paid_out_at: string | null
          payment_transaction_id: string
          payout_txid: string | null
          price_id: string
          status: string
          txc: number
          usd: number
          user_id: string
        }
        Insert: {
          created_at?: string
          environment?: string
          error?: string | null
          id?: string
          locked_rate: number
          paid_out_at?: string | null
          payment_transaction_id: string
          payout_txid?: string | null
          price_id: string
          status?: string
          txc: number
          usd: number
          user_id: string
        }
        Update: {
          created_at?: string
          environment?: string
          error?: string | null
          id?: string
          locked_rate?: number
          paid_out_at?: string | null
          payment_transaction_id?: string
          payout_txid?: string | null
          price_id?: string
          status?: string
          txc?: number
          usd?: number
          user_id?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          amount_txc: number | null
          created_at: string
          feature: string | null
          home_id: string | null
          id: string
          kind: string
          notes: string | null
          period: string | null
          reference: string | null
          txc: number
          usd: number | null
          usd_rate: number | null
          user_id: string
        }
        Insert: {
          amount_txc?: number | null
          created_at?: string
          feature?: string | null
          home_id?: string | null
          id?: string
          kind: string
          notes?: string | null
          period?: string | null
          reference?: string | null
          txc: number
          usd?: number | null
          usd_rate?: number | null
          user_id: string
        }
        Update: {
          amount_txc?: number | null
          created_at?: string
          feature?: string | null
          home_id?: string | null
          id?: string
          kind?: string
          notes?: string | null
          period?: string | null
          reference?: string | null
          txc?: number
          usd?: number | null
          usd_rate?: number | null
          user_id?: string
        }
        Relationships: []
      }
      email_prefs: {
        Row: {
          frequency: string
          hour: number
          last_sent_at: string | null
          notify_due: boolean
          notify_low_balance: boolean
          notify_overdue: boolean
          timezone: string
          updated_at: string
          user_id: string
          weekday: number
        }
        Insert: {
          frequency?: string
          hour?: number
          last_sent_at?: string | null
          notify_due?: boolean
          notify_low_balance?: boolean
          notify_overdue?: boolean
          timezone?: string
          updated_at?: string
          user_id: string
          weekday?: number
        }
        Update: {
          frequency?: string
          hour?: number
          last_sent_at?: string | null
          notify_due?: boolean
          notify_low_balance?: boolean
          notify_overdue?: boolean
          timezone?: string
          updated_at?: string
          user_id?: string
          weekday?: number
        }
        Relationships: []
      }
      ff_seals: {
        Row: {
          anchored_at: string | null
          cid: string | null
          error: string | null
          home_id: string
          media_id: string
          public_url: string | null
          record_id: string | null
          status: string
          txid: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          anchored_at?: string | null
          cid?: string | null
          error?: string | null
          home_id: string
          media_id: string
          public_url?: string | null
          record_id?: string | null
          status?: string
          txid?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          anchored_at?: string | null
          cid?: string | null
          error?: string | null
          home_id?: string
          media_id?: string
          public_url?: string | null
          record_id?: string | null
          status?: string
          txid?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ff_seals_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ff_seals_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: true
            referencedRelation: "log_media"
            referencedColumns: ["id"]
          },
        ]
      }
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
      home_members: {
        Row: {
          created_at: string
          home_id: string
          label: string
          user_id: string
        }
        Insert: {
          created_at?: string
          home_id: string
          label: string
          user_id: string
        }
        Update: {
          created_at?: string
          home_id?: string
          label?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_members_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      home_shares: {
        Row: {
          created_at: string
          expires_at: string | null
          home_id: string
          id: string
          label: string | null
          revoked_at: string | null
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          home_id: string
          id?: string
          label?: string | null
          revoked_at?: string | null
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          home_id?: string
          id?: string
          label?: string | null
          revoked_at?: string | null
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_shares_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      home_transfers: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          cancelled_at: string | null
          created_at: string
          expires_at: string
          from_user: string
          home_id: string
          id: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          cancelled_at?: string | null
          created_at?: string
          expires_at: string
          from_user: string
          home_id: string
          id?: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          cancelled_at?: string | null
          created_at?: string
          expires_at?: string
          from_user?: string
          home_id?: string
          id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_transfers_home_id_fkey"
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
          ff_asset_id: string | null
          ff_public_url: string | null
          id: string
          lease: Json | null
          lease_path: string | null
          occupancy: string
          profile: Json
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          ff_asset_id?: string | null
          ff_public_url?: string | null
          id?: string
          lease?: Json | null
          lease_path?: string | null
          occupancy?: string
          profile?: Json
          user_id?: string
        }
        Update: {
          address?: string
          created_at?: string
          ff_asset_id?: string | null
          ff_public_url?: string | null
          id?: string
          lease?: Json | null
          lease_path?: string | null
          occupancy?: string
          profile?: Json
          user_id?: string
        }
        Relationships: []
      }
      household_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          expires_at: string
          home_id: string
          id: string
          label: string
          owner_id: string
          revoked_at: string | null
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          expires_at: string
          home_id: string
          id?: string
          label: string
          owner_id: string
          revoked_at?: string | null
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          expires_at?: string
          home_id?: string
          id?: string
          label?: string
          owner_id?: string
          revoked_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_invites_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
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
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string | null
          diy: boolean
          est_minutes: number | null
          frequency_months: number
          home_id: string
          id: string
          item_name: string | null
          last_done: string | null
          lease_clause: string | null
          lease_required: boolean
          next_due: string
          priority: string
          season: string | null
          title: string
          user_id: string
          warranty_critical: boolean
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          diy?: boolean
          est_minutes?: number | null
          frequency_months?: number
          home_id: string
          id?: string
          item_name?: string | null
          last_done?: string | null
          lease_clause?: string | null
          lease_required?: boolean
          next_due?: string
          priority?: string
          season?: string | null
          title: string
          user_id?: string
          warranty_critical?: boolean
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          diy?: boolean
          est_minutes?: number | null
          frequency_months?: number
          home_id?: string
          id?: string
          item_name?: string | null
          last_done?: string | null
          lease_clause?: string | null
          lease_required?: boolean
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
      telegram_link_codes: {
        Row: {
          code: string
          expires_at: string
          user_id: string
        }
        Insert: {
          code: string
          expires_at: string
          user_id: string
        }
        Update: {
          code?: string
          expires_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_links: {
        Row: {
          chat_enabled: boolean
          chat_id: number
          default_home_id: string | null
          linked_at: string
          notify_due: boolean
          notify_low_balance: boolean
          notify_overdue: boolean
          user_id: string
          username: string | null
        }
        Insert: {
          chat_enabled?: boolean
          chat_id: number
          default_home_id?: string | null
          linked_at?: string
          notify_due?: boolean
          notify_low_balance?: boolean
          notify_overdue?: boolean
          user_id: string
          username?: string | null
        }
        Update: {
          chat_enabled?: boolean
          chat_id?: number
          default_home_id?: string | null
          linked_at?: string
          notify_due?: boolean
          notify_low_balance?: boolean
          notify_overdue?: boolean
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      telegram_notices: {
        Row: {
          key: string
          sent_at: string
          user_id: string
        }
        Insert: {
          key: string
          sent_at?: string
          user_id: string
        }
        Update: {
          key?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_updates: {
        Row: {
          created_at: string
          update_id: number
        }
        Insert: {
          created_at?: string
          update_id: number
        }
        Update: {
          created_at?: string
          update_id?: number
        }
        Relationships: []
      }
      txc_sweeps: {
        Row: {
          amount_txc: number
          created_at: string
          error: string | null
          id: string
          inputs: number
          txid: string | null
        }
        Insert: {
          amount_txc?: number
          created_at?: string
          error?: string | null
          id?: string
          inputs?: number
          txid?: string | null
        }
        Update: {
          amount_txc?: number
          created_at?: string
          error?: string | null
          id?: string
          inputs?: number
          txid?: string | null
        }
        Relationships: []
      }
      txc_wallets: {
        Row: {
          address: string
          created_at: string
          derivation_index: number
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          derivation_index: number
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          derivation_index?: number
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      accept_household_invite: { Args: { _token: string }; Returns: string }
      can_access_home: { Args: { _home: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      household_task_action: {
        Args: { _assignee?: string; _entry?: string; _task: string }
        Returns: undefined
      }
      my_property_allowance: {
        Args: never
        Returns: {
          property_count: number
          property_limit: number
        }[]
      }
      next_wallet_index: { Args: never; Returns: number }
      property_allowance_for: { Args: { _user_id: string }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "user"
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
    },
  },
} as const
