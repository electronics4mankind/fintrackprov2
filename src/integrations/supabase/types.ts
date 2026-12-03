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
      budgets: {
        Row: {
          budget_limit: number
          category: string
          created_at: string
          id: string
          month: string
          spent: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          budget_limit: number
          category: string
          created_at?: string
          id?: string
          month: string
          spent?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          budget_limit?: number
          category?: string
          created_at?: string
          id?: string
          month?: string
          spent?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          label: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          label: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          label?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      emergency_fund_transactions: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          note: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      investment_holdings: {
        Row: {
          category: string
          created_at: string
          current_value: number
          id: string
          invested_amount: number
          monthly_contribution: number
          name: string
          notes: string | null
          started_on: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          current_value?: number
          id?: string
          invested_amount?: number
          monthly_contribution?: number
          name: string
          notes?: string | null
          started_on?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          current_value?: number
          id?: string
          invested_amount?: number
          monthly_contribution?: number
          name?: string
          notes?: string | null
          started_on?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      other_account_transactions: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          date: string
          id: string
          note: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "other_account_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "other_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      other_accounts: {
        Row: {
          bank_name: string
          created_at: string
          holder_name: string
          id: string
          location: string | null
          opening_balance: number
          ownership: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bank_name: string
          created_at?: string
          holder_name: string
          id?: string
          location?: string | null
          opening_balance?: number
          ownership?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bank_name?: string
          created_at?: string
          holder_name?: string
          id?: string
          location?: string | null
          opening_balance?: number
          ownership?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          created_at: string
          email: string | null
          expires_at: string
          id: string
          otp_code: string
          phone: string | null
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          expires_at: string
          id?: string
          otp_code: string
          phone?: string | null
          user_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          email?: string | null
          expires_at?: string
          id?: string
          otp_code?: string
          phone?: string | null
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bank_name: string | null
          branch_name: string | null
          created_at: string
          currency_code: string | null
          email: string | null
          email_budget_alerts: boolean | null
          email_emergency_fund_alerts: boolean
          email_monthly_report: boolean | null
          email_recurring_reminder: boolean | null
          email_spending_limit_alerts: boolean
          email_weekly_summary: boolean | null
          emergency_fund_threshold: number | null
          id: string
          name: string | null
          phone_number: string | null
          spending_limit_amount: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bank_name?: string | null
          branch_name?: string | null
          created_at?: string
          currency_code?: string | null
          email?: string | null
          email_budget_alerts?: boolean | null
          email_emergency_fund_alerts?: boolean
          email_monthly_report?: boolean | null
          email_recurring_reminder?: boolean | null
          email_spending_limit_alerts?: boolean
          email_weekly_summary?: boolean | null
          emergency_fund_threshold?: number | null
          id?: string
          name?: string | null
          phone_number?: string | null
          spending_limit_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bank_name?: string | null
          branch_name?: string | null
          created_at?: string
          currency_code?: string | null
          email?: string | null
          email_budget_alerts?: boolean | null
          email_emergency_fund_alerts?: boolean
          email_monthly_report?: boolean | null
          email_recurring_reminder?: boolean | null
          email_spending_limit_alerts?: boolean
          email_weekly_summary?: boolean | null
          emergency_fund_threshold?: number | null
          id?: string
          name?: string | null
          phone_number?: string | null
          spending_limit_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          category: string | null
          color: string | null
          created_at: string
          current_amount: number
          icon: string | null
          id: string
          name: string
          target_amount: number
          target_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string
          current_amount?: number
          icon?: string | null
          id?: string
          name: string
          target_amount: number
          target_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string
          current_amount?: number
          icon?: string | null
          id?: string
          name?: string
          target_amount?: number
          target_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sms_import_history: {
        Row: {
          amount: number
          counterparty: string | null
          created_at: string
          description: string
          detected_type: string
          id: string
          message_date: string
          processed_at: string
          remarks: string | null
          sms_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          counterparty?: string | null
          created_at?: string
          description: string
          detected_type: string
          id?: string
          message_date: string
          processed_at?: string
          remarks?: string | null
          sms_id: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          counterparty?: string | null
          created_at?: string
          description?: string
          detected_type?: string
          id?: string
          message_date?: string
          processed_at?: string
          remarks?: string | null
          sms_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spending_goals: {
        Row: {
          category: string
          created_at: string
          id: string
          month: string
          target_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          month: string
          target_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          month?: string
          target_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          category: string
          created_at: string
          credit_from: string | null
          date: string
          debit_to: string | null
          description: string
          id: string
          is_recurring: boolean | null
          recurring_frequency: string | null
          remarks: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          credit_from?: string | null
          date?: string
          debit_to?: string | null
          description: string
          id?: string
          is_recurring?: boolean | null
          recurring_frequency?: string | null
          remarks?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          credit_from?: string | null
          date?: string
          debit_to?: string | null
          description?: string
          id?: string
          is_recurring?: boolean | null
          recurring_frequency?: string | null
          remarks?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      upcoming_payments: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string
          due_date: string
          id: string
          notes: string | null
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          description: string
          due_date: string
          id?: string
          notes?: string | null
          status?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string
          due_date?: string
          id?: string
          notes?: string | null
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
