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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          slug: string
          sort?: number
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          item_id: string | null
          last_message_at: string
          last_message_preview: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id?: string | null
          last_message_at?: string
          last_message_preview?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string | null
          last_message_at?: string
          last_message_preview?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          area: string
          category_id: string
          city: string
          completed_at: string | null
          condition: Database["public"]["Enums"]["item_condition"]
          created_at: string
          description: string
          embedding: string | null
          exchange_wants: string
          id: string
          images: string[]
          is_sample: boolean
          listing_type: Database["public"]["Enums"]["listing_type"]
          owner_id: string | null
          price: number | null
          status: Database["public"]["Enums"]["item_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          category_id: string
          city: string
          completed_at?: string | null
          condition?: Database["public"]["Enums"]["item_condition"]
          created_at?: string
          description?: string
          embedding?: string | null
          exchange_wants?: string
          id?: string
          images?: string[]
          is_sample?: boolean
          listing_type: Database["public"]["Enums"]["listing_type"]
          owner_id?: string | null
          price?: number | null
          status?: Database["public"]["Enums"]["item_status"]
          title: string
          updated_at?: string
        }
        Update: {
          area?: string
          category_id?: string
          city?: string
          completed_at?: string | null
          condition?: Database["public"]["Enums"]["item_condition"]
          created_at?: string
          description?: string
          embedding?: string | null
          exchange_wants?: string
          id?: string
          images?: string[]
          is_sample?: boolean
          listing_type?: Database["public"]["Enums"]["listing_type"]
          owner_id?: string | null
          price?: number | null
          status?: Database["public"]["Enums"]["item_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ngo_needs: {
        Row: {
          category_id: string | null
          created_at: string
          description: string
          id: string
          is_open: boolean
          ngo_id: string
          quantity: number
          title: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          is_open?: boolean
          ngo_id: string
          quantity?: number
          title: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          is_open?: boolean
          ngo_id?: string
          quantity?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ngo_needs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ngo_needs_ngo_id_fkey"
            columns: ["ngo_id"]
            isOneToOne: false
            referencedRelation: "ngo_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ngo_profiles: {
        Row: {
          admin_note: string
          city: string
          contact_email: string
          contact_phone: string
          created_at: string
          description: string
          focus_areas: string
          id: string
          org_name: string
          registration_number: string
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["ngo_status"]
          verified_at: string | null
          website: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          city?: string
          contact_email?: string
          contact_phone?: string
          created_at?: string
          description?: string
          focus_areas?: string
          id?: string
          org_name: string
          registration_number?: string
          updated_at?: string
          user_id: string
          verification_status?: Database["public"]["Enums"]["ngo_status"]
          verified_at?: string | null
          website?: string
        }
        Update: {
          admin_note?: string
          city?: string
          contact_email?: string
          contact_phone?: string
          created_at?: string
          description?: string
          focus_areas?: string
          id?: string
          org_name?: string
          registration_number?: string
          updated_at?: string
          user_id?: string
          verification_status?: Database["public"]["Enums"]["ngo_status"]
          verified_at?: string | null
          website?: string
        }
        Relationships: [
          {
            foreignKeyName: "ngo_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          link: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          email: string
          phone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: string
          phone?: string
          user_id: string
        }
        Update: {
          email?: string
          phone?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string
          city: string
          created_at: string
          full_name: string
          id: string
          is_suspended: boolean
          updated_at: string
          user_type: Database["public"]["Enums"]["user_type"]
        }
        ComputedFields: never
        Insert: {
          bio?: string
          city?: string
          created_at?: string
          full_name?: string
          id: string
          is_suspended?: boolean
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Update: {
          bio?: string
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          is_suspended?: boolean
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Relationships: []
      }
      reports: {
        Row: {
          admin_note: string
          created_at: string
          details: string
          id: string
          item_id: string | null
          reason: string
          reported_user_id: string | null
          reporter_id: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["report_status"]
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          created_at?: string
          details?: string
          id?: string
          item_id?: string | null
          reason: string
          reported_user_id?: string | null
          reporter_id: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          admin_note?: string
          created_at?: string
          details?: string
          id?: string
          item_id?: string | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "reports_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          created_at: string
          id: string
          item_id: string
          message: string
          offer: string
          owner_confirmed: boolean
          owner_id: string
          requester_confirmed: boolean
          requester_id: string
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          message?: string
          offer?: string
          owner_confirmed?: boolean
          owner_id: string
          requester_confirmed?: boolean
          requester_id: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          message?: string
          offer?: string
          owner_confirmed?: boolean
          owner_id?: string
          requester_confirmed?: boolean
          requester_id?: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          category_name: string
          city: string
          completed_at: string
          giver_id: string | null
          id: string
          item_id: string | null
          item_title: string
          listing_type: Database["public"]["Enums"]["listing_type"]
          price: number | null
          receiver_id: string | null
          request_id: string | null
        }
        ComputedFields: never
        Insert: {
          category_name?: string
          city?: string
          completed_at?: string
          giver_id?: string | null
          id?: string
          item_id?: string | null
          item_title: string
          listing_type: Database["public"]["Enums"]["listing_type"]
          price?: number | null
          receiver_id?: string | null
          request_id?: string | null
        }
        Update: {
          category_name?: string
          city?: string
          completed_at?: string
          giver_id?: string | null
          id?: string
          item_id?: string | null
          item_title?: string
          listing_type?: Database["public"]["Enums"]["listing_type"]
          price?: number | null
          receiver_id?: string | null
          request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_giver_id_fkey"
            columns: ["giver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "requests"
            referencedColumns: ["id"]
          },
        ]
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
      admin_delete_samples: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_resolve_report: {
        Args: {
          _note?: string
          _report: string
          _status: Database["public"]["Enums"]["report_status"]
        }
        Returns: undefined
      }
      admin_set_admin: {
        Args: { _is_admin: boolean; _user: string }
        Returns: undefined
      }
      admin_set_ngo_status: {
        Args: {
          _ngo: string
          _note?: string
          _status: Database["public"]["Enums"]["ngo_status"]
        }
        Returns: undefined
      }
      admin_set_suspended: {
        Args: { _suspended: boolean; _user: string }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_storage_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      available_cities: {
        Args: Record<PropertyKey, never>
        Returns: {
          city: string
          item_count: number
        }[]
      }
      confirm_request: { Args: { _request: string }; Returns: Json }
      create_request: {
        Args: { _item: string; _message?: string; _offer?: string }
        Returns: string
      }
      dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_blocked_between: { Args: { _a: string; _b: string }; Returns: boolean }
      mark_conversation_read: {
        Args: { _conversation: string }
        Returns: undefined
      }
      match_items: {
        Args: { _embedding: string; _limit?: number }
        Returns: {
          id: string
          similarity: number
        }[]
      }
      notify: {
        Args: {
          _body: string
          _link: string
          _title: string
          _type: string
          _user: string
        }
        Returns: undefined
      }
      platform_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      recommend_items: {
        Args: { _limit?: number }
        Returns: {
          id: string
          similarity: number
        }[]
      }
      respond_to_request: {
        Args: { _action: string; _request: string }
        Returns: undefined
      }
      send_message: {
        Args: { _body: string; _conversation: string }
        Returns: string
      }
      set_item_visibility: {
        Args: { _item: string; _visible: boolean }
        Returns: undefined
      }
      start_conversation: {
        Args: { _item?: string; _other: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "user"
      item_condition: "new" | "like_new" | "good" | "fair"
      item_status: "available" | "reserved" | "completed" | "removed"
      listing_type: "donation" | "exchange" | "sale"
      ngo_status: "pending" | "verified" | "rejected"
      report_status: "pending" | "action_taken" | "dismissed"
      request_status:
        | "pending"
        | "accepted"
        | "rejected"
        | "cancelled"
        | "completed"
      user_type: "individual" | "student" | "ngo"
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
      item_condition: ["new", "like_new", "good", "fair"],
      item_status: ["available", "reserved", "completed", "removed"],
      listing_type: ["donation", "exchange", "sale"],
      ngo_status: ["pending", "verified", "rejected"],
      report_status: ["pending", "action_taken", "dismissed"],
      request_status: [
        "pending",
        "accepted",
        "rejected",
        "cancelled",
        "completed",
      ],
      user_type: ["individual", "student", "ngo"],
    },
  },
} as const
