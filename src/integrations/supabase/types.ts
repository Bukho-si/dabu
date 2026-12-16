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
      accounts: {
        Row: {
          active: boolean
          code: string
          created_at: string
          currency: string
          id: string
          is_system: boolean
          name: string
          organization_id: string
          type: Database["public"]["Enums"]["account_type"]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          currency: string
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          type: Database["public"]["Enums"]["account_type"]
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          currency?: string
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          type?: Database["public"]["Enums"]["account_type"]
        }
        Relationships: [
          {
            foreignKeyName: "accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_user_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string | null
          id: number
          organization_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: number
          organization_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: number
          organization_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata_json: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata_json?: Json | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata_json?: Json | null
        }
        Relationships: []
      }
      billing_plans: {
        Row: {
          created_at: string
          id: string
          max_members: number | null
          min_members: number
          name: string
          price_minor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_members?: number | null
          min_members?: number
          name: string
          price_minor: number
        }
        Update: {
          created_at?: string
          id?: string
          max_members?: number | null
          min_members?: number
          name?: string
          price_minor?: number
        }
        Relationships: []
      }
      contribution_cycles: {
        Row: {
          closes_on: string
          created_at: string
          deadline: string
          id: string
          is_closed: boolean
          week_end_date: string
          week_start_date: string
        }
        ComputedFields: never
        Insert: {
          closes_on: string
          created_at?: string
          deadline: string
          id?: string
          is_closed?: boolean
          week_end_date: string
          week_start_date: string
        }
        Update: {
          closes_on?: string
          created_at?: string
          deadline?: string
          id?: string
          is_closed?: boolean
          week_end_date?: string
          week_start_date?: string
        }
        Relationships: []
      }
      contribution_settings: {
        Row: {
          accident_emergency_amount: number
          cash_atm_fee_amount: number
          created_at: string
          funeral_emergency_amount: number
          id: string
          joining_fee_amount: number
          late_fine_amount: number
          loss_of_beneficiary_amount: number
          loss_of_member_amount: number
          personal_loan_monthly_cap: number
          petrol_loan_weekly_cap: number
          updated_at: string
          weekly_subscription_amount: number
        }
        ComputedFields: never
        Insert: {
          accident_emergency_amount?: number
          cash_atm_fee_amount?: number
          created_at?: string
          funeral_emergency_amount?: number
          id?: string
          joining_fee_amount?: number
          late_fine_amount?: number
          loss_of_beneficiary_amount?: number
          loss_of_member_amount?: number
          personal_loan_monthly_cap?: number
          petrol_loan_weekly_cap?: number
          updated_at?: string
          weekly_subscription_amount?: number
        }
        Update: {
          accident_emergency_amount?: number
          cash_atm_fee_amount?: number
          created_at?: string
          funeral_emergency_amount?: number
          id?: string
          joining_fee_amount?: number
          late_fine_amount?: number
          loss_of_beneficiary_amount?: number
          loss_of_member_amount?: number
          personal_loan_monthly_cap?: number
          petrol_loan_weekly_cap?: number
          updated_at?: string
          weekly_subscription_amount?: number
        }
        Relationships: []
      }
      cycles: {
        Row: {
          amount_minor: number
          created_at: string
          created_by: string
          due_on: string
          ends_on: string | null
          id: string
          organization_id: string
          sequence: number
          starts_on: string
          status: Database["public"]["Enums"]["org_cycle_status"]
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          created_by: string
          due_on: string
          ends_on?: string | null
          id?: string
          organization_id: string
          sequence: number
          starts_on: string
          status?: Database["public"]["Enums"]["org_cycle_status"]
        }
        Update: {
          amount_minor?: number
          created_at?: string
          created_by?: string
          due_on?: string
          ends_on?: string | null
          id?: string
          organization_id?: string
          sequence?: number
          starts_on?: string
          status?: Database["public"]["Enums"]["org_cycle_status"]
        }
        Relationships: [
          {
            foreignKeyName: "cycles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      deposit_channels: {
        Row: {
          active: boolean
          approved_at: string | null
          approved_by: string | null
          created_at: string
          details: string
          id: string
          instructions: string | null
          label: string
          method: string
          organization_id: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          details: string
          id?: string
          instructions?: string | null
          label: string
          method: string
          organization_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          active?: boolean
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          details?: string
          id?: string
          instructions?: string | null
          label?: string
          method?: string
          organization_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "deposit_channels_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          content: string
          created_at: string
          created_by: string
          id: string
          kind: string
          organization_id: string
          status: string
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          created_by: string
          id?: string
          kind: string
          organization_id: string
          status?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          organization_id?: string
          status?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contributor_payments: {
        Row: {
          amount: number
          contributor_id: string
          created_at: string
          event_id: string
          id: string
          notes: string | null
          payment_date: string
          recorded_by: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          contributor_id: string
          created_at?: string
          event_id: string
          id?: string
          notes?: string | null
          payment_date?: string
          recorded_by: string
        }
        Update: {
          amount?: number
          contributor_id?: string
          created_at?: string
          event_id?: string
          id?: string
          notes?: string | null
          payment_date?: string
          recorded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_contributor_payments_contributor_id_fkey"
            columns: ["contributor_id"]
            isOneToOne: false
            referencedRelation: "emergency_contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_contributor_payments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "emergency_events"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contributors: {
        Row: {
          amount_due: number
          amount_paid: number
          contributor_type: string
          created_at: string
          event_id: string
          external_name: string | null
          external_phone: string | null
          id: string
          member_user_id: string | null
          payment_status: string
          recorded_by_admin: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_due?: number
          amount_paid?: number
          contributor_type?: string
          created_at?: string
          event_id: string
          external_name?: string | null
          external_phone?: string | null
          id?: string
          member_user_id?: string | null
          payment_status?: string
          recorded_by_admin?: string | null
          updated_at?: string
        }
        Update: {
          amount_due?: number
          amount_paid?: number
          contributor_type?: string
          created_at?: string
          event_id?: string
          external_name?: string | null
          external_phone?: string | null
          id?: string
          member_user_id?: string | null
          payment_status?: string
          recorded_by_admin?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_contributors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "emergency_events"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_dues: {
        Row: {
          amount_due: number
          amount_paid: number
          created_at: string
          event_id: string
          id: string
          member_user_id: string
          status: Database["public"]["Enums"]["emergency_due_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_due: number
          amount_paid?: number
          created_at?: string
          event_id: string
          id?: string
          member_user_id: string
          status?: Database["public"]["Enums"]["emergency_due_status"]
          updated_at?: string
        }
        Update: {
          amount_due?: number
          amount_paid?: number
          created_at?: string
          event_id?: string
          id?: string
          member_user_id?: string
          status?: Database["public"]["Enums"]["emergency_due_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_dues_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "emergency_events"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_events: {
        Row: {
          amount_per_member: number
          created_at: string
          created_by: string
          description: string | null
          event_date: string
          id: string
          payment_deadline: string | null
          status: Database["public"]["Enums"]["emergency_event_status"]
          title: string
          type: Database["public"]["Enums"]["emergency_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_per_member: number
          created_at?: string
          created_by: string
          description?: string | null
          event_date: string
          id?: string
          payment_deadline?: string | null
          status?: Database["public"]["Enums"]["emergency_event_status"]
          title: string
          type: Database["public"]["Enums"]["emergency_type"]
          updated_at?: string
        }
        Update: {
          amount_per_member?: number
          created_at?: string
          created_by?: string
          description?: string | null
          event_date?: string
          id?: string
          payment_deadline?: string | null
          status?: Database["public"]["Enums"]["emergency_event_status"]
          title?: string
          type?: Database["public"]["Enums"]["emergency_type"]
          updated_at?: string
        }
        Relationships: []
      }
      emergency_payment_history: {
        Row: {
          amount: number
          created_at: string
          due_id: string
          event_id: string
          id: string
          member_user_id: string
          notes: string | null
          payment_date: string
          recorded_by: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          due_id: string
          event_id: string
          id?: string
          member_user_id: string
          notes?: string | null
          payment_date?: string
          recorded_by: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_id?: string
          event_id?: string
          id?: string
          member_user_id?: string
          notes?: string | null
          payment_date?: string
          recorded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_payment_history_due_id_fkey"
            columns: ["due_id"]
            isOneToOne: false
            referencedRelation: "emergency_dues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_payment_history_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "emergency_events"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_ledger: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          member_user_id: string
          reference_id: string | null
          transaction_type: Database["public"]["Enums"]["ledger_transaction_type"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          member_user_id: string
          reference_id?: string | null
          transaction_type: Database["public"]["Enums"]["ledger_transaction_type"]
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          member_user_id?: string
          reference_id?: string | null
          transaction_type?: Database["public"]["Enums"]["ledger_transaction_type"]
        }
        Relationships: []
      }
      funeral_contributions: {
        Row: {
          amount_minor: number
          channel: string
          created_at: string
          event_id: string
          id: string
          member_id: string
          organization_id: string
          paid_by_name: string | null
          receipt_no: string | null
          recorded_by: string
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          channel: string
          created_at?: string
          event_id: string
          id?: string
          member_id: string
          organization_id: string
          paid_by_name?: string | null
          receipt_no?: string | null
          recorded_by: string
          reference?: string | null
        }
        Update: {
          amount_minor?: number
          channel?: string
          created_at?: string
          event_id?: string
          id?: string
          member_id?: string
          organization_id?: string
          paid_by_name?: string | null
          receipt_no?: string | null
          recorded_by?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funeral_contributions_organization_id_event_id_fkey"
            columns: ["organization_id", "event_id"]
            isOneToOne: false
            referencedRelation: "funeral_events"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "funeral_contributions_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      funeral_events: {
        Row: {
          created_at: string
          created_by: string
          deadline_at: string | null
          deceased_name: string
          disbursed_amount_minor: number
          disbursed_at: string | null
          disbursed_to_name: string | null
          disbursement_reference: string | null
          family_contact_name: string | null
          family_contact_phone: string | null
          id: string
          kind: string
          notice_text: string | null
          organization_id: string
          public_token: string
          status: string
          subkind: string | null
          target_per_member_minor: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          deadline_at?: string | null
          deceased_name: string
          disbursed_amount_minor?: number
          disbursed_at?: string | null
          disbursed_to_name?: string | null
          disbursement_reference?: string | null
          family_contact_name?: string | null
          family_contact_phone?: string | null
          id?: string
          kind?: string
          notice_text?: string | null
          organization_id: string
          public_token?: string
          status?: string
          subkind?: string | null
          target_per_member_minor: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          deadline_at?: string | null
          deceased_name?: string
          disbursed_amount_minor?: number
          disbursed_at?: string | null
          disbursed_to_name?: string | null
          disbursement_reference?: string | null
          family_contact_name?: string | null
          family_contact_phone?: string | null
          id?: string
          kind?: string
          notice_text?: string | null
          organization_id?: string
          public_token?: string
          status?: string
          subkind?: string | null
          target_per_member_minor?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "funeral_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      group_rules: {
        Row: {
          amount_per_member_minor: number
          beneficiary_required: boolean
          benefit_minor: number
          cycle_frequency: string
          due_day: number | null
          funeral_benefit_minor: number
          funeral_waiting_period_days: number
          grace_days: number
          joining_fee_enabled: boolean
          joining_fee_minor: number
          late_penalty_minor: number
          loan_interest_model: string
          loan_late_penalty_minor: number
          max_loan_pct_bps: number | null
          max_loan_term_days: number | null
          organization_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_per_member_minor?: number
          beneficiary_required?: boolean
          benefit_minor?: number
          cycle_frequency?: string
          due_day?: number | null
          funeral_benefit_minor?: number
          funeral_waiting_period_days?: number
          grace_days?: number
          joining_fee_enabled?: boolean
          joining_fee_minor?: number
          late_penalty_minor?: number
          loan_interest_model?: string
          loan_late_penalty_minor?: number
          max_loan_pct_bps?: number | null
          max_loan_term_days?: number | null
          organization_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount_per_member_minor?: number
          beneficiary_required?: boolean
          benefit_minor?: number
          cycle_frequency?: string
          due_day?: number | null
          funeral_benefit_minor?: number
          funeral_waiting_period_days?: number
          grace_days?: number
          joining_fee_enabled?: boolean
          joining_fee_minor?: number
          late_penalty_minor?: number
          loan_interest_model?: string
          loan_late_penalty_minor?: number
          max_loan_pct_bps?: number | null
          max_loan_term_days?: number | null
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          max_uses: number
          organization_id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["org_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          max_uses?: number
          organization_id: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["org_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash: string
          used_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          max_uses?: number
          organization_id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["org_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          token_hash?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_minor: number
          created_at: string
          due_on: string | null
          id: string
          organization_id: string
          paid_on: string | null
          reference: string | null
          status: string
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          due_on?: string | null
          id?: string
          organization_id: string
          paid_on?: string | null
          reference?: string | null
          status?: string
          subscription_id?: string | null
        }
        Update: {
          amount_minor?: number
          created_at?: string
          due_on?: string | null
          id?: string
          organization_id?: string
          paid_on?: string | null
          reference?: string | null
          status?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          created_at: string
          entry_date: string
          id: string
          idempotency_key: string
          memo: string
          organization_id: string
          posted_by: string
          reversal_of: string | null
          source_id: string | null
          source_type: string
          status: Database["public"]["Enums"]["journal_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_date?: string
          id?: string
          idempotency_key: string
          memo: string
          organization_id: string
          posted_by: string
          reversal_of?: string | null
          source_id?: string | null
          source_type: string
          status?: Database["public"]["Enums"]["journal_status"]
        }
        Update: {
          created_at?: string
          entry_date?: string
          id?: string
          idempotency_key?: string
          memo?: string
          organization_id?: string
          posted_by?: string
          reversal_of?: string | null
          source_id?: string | null
          source_type?: string
          status?: Database["public"]["Enums"]["journal_status"]
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_organization_id_reversal_of_fkey"
            columns: ["organization_id", "reversal_of"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      journal_lines: {
        Row: {
          account_id: string
          created_at: string
          credit_minor: number
          debit_minor: number
          entry_id: string
          event_id: string | null
          id: string
          member_id: string | null
          memo: string | null
          obligation_id: string | null
          organization_id: string
          payment_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          credit_minor?: number
          debit_minor?: number
          entry_id: string
          event_id?: string | null
          id?: string
          member_id?: string | null
          memo?: string | null
          obligation_id?: string | null
          organization_id: string
          payment_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          credit_minor?: number
          debit_minor?: number
          entry_id?: string
          event_id?: string | null
          id?: string
          member_id?: string | null
          memo?: string | null
          obligation_id?: string | null
          organization_id?: string
          payment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_lines_event_fk"
            columns: ["organization_id", "event_id"]
            isOneToOne: false
            referencedRelation: "funeral_events"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "journal_lines_obligation_fk"
            columns: ["organization_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "journal_lines_organization_id_account_id_fkey"
            columns: ["organization_id", "account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "journal_lines_organization_id_entry_id_fkey"
            columns: ["organization_id", "entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "journal_lines_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "journal_lines_payment_fk"
            columns: ["organization_id", "payment_id"]
            isOneToOne: false
            referencedRelation: "org_payments"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      lines: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_repayments: {
        Row: {
          amount: number
          created_at: string
          id: string
          loan_id: string
          paid_at: string
          recorded_by: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          loan_id: string
          paid_at?: string
          recorded_by: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          loan_id?: string
          paid_at?: string
          recorded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_repayments_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_settings: {
        Row: {
          created_at: string
          id: string
          interest_type: string
          personal_interest_rate_percent: number
          personal_repayment_days: number
          petrol_interest_rate_percent: number
          petrol_repayment_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          interest_type?: string
          personal_interest_rate_percent?: number
          personal_repayment_days?: number
          petrol_interest_rate_percent?: number
          petrol_repayment_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          interest_type?: string
          personal_interest_rate_percent?: number
          personal_repayment_days?: number
          petrol_interest_rate_percent?: number
          petrol_repayment_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      loans: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          disbursed_at: string | null
          disbursed_by: string | null
          due_date: string | null
          id: string
          interest_amount: number | null
          interest_rate_percent: number | null
          locked_at: string | null
          locked_by: string | null
          member_user_id: string
          outstanding_balance: number
          reason: string | null
          rejection_reason: string | null
          repayment_period: string | null
          repayment_plan: string | null
          requested_at: string
          status: Database["public"]["Enums"]["loan_status"]
          total_repayable: number | null
          type: Database["public"]["Enums"]["loan_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          disbursed_at?: string | null
          disbursed_by?: string | null
          due_date?: string | null
          id?: string
          interest_amount?: number | null
          interest_rate_percent?: number | null
          locked_at?: string | null
          locked_by?: string | null
          member_user_id: string
          outstanding_balance: number
          reason?: string | null
          rejection_reason?: string | null
          repayment_period?: string | null
          repayment_plan?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["loan_status"]
          total_repayable?: number | null
          type: Database["public"]["Enums"]["loan_type"]
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          disbursed_at?: string | null
          disbursed_by?: string | null
          due_date?: string | null
          id?: string
          interest_amount?: number | null
          interest_rate_percent?: number | null
          locked_at?: string | null
          locked_by?: string | null
          member_user_id?: string
          outstanding_balance?: number
          reason?: string | null
          rejection_reason?: string | null
          repayment_period?: string | null
          repayment_plan?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["loan_status"]
          total_repayable?: number | null
          type?: Database["public"]["Enums"]["loan_type"]
          updated_at?: string
        }
        Relationships: []
      }
      member_join_requests: {
        Row: {
          display_name: string | null
          id: string
          organization_id: string
          phone: string | null
          requested_at: string
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name?: string | null
          id?: string
          organization_id: string
          phone?: string | null
          requested_at?: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          display_name?: string | null
          id?: string
          organization_id?: string
          phone?: string | null
          requested_at?: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_join_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      member_profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          join_date: string
          joining_fee_paid: boolean
          joining_fee_paid_total: number
          membership_slots: number
          phone: string | null
          status: Database["public"]["Enums"]["member_status"]
          uber_driver_id: string | null
          updated_at: string
          user_id: string
          vehicle_reg: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          join_date?: string
          joining_fee_paid?: boolean
          joining_fee_paid_total?: number
          membership_slots?: number
          phone?: string | null
          status?: Database["public"]["Enums"]["member_status"]
          uber_driver_id?: string | null
          updated_at?: string
          user_id: string
          vehicle_reg?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          join_date?: string
          joining_fee_paid?: boolean
          joining_fee_paid_total?: number
          membership_slots?: number
          phone?: string | null
          status?: Database["public"]["Enums"]["member_status"]
          uber_driver_id?: string | null
          updated_at?: string
          user_id?: string
          vehicle_reg?: string | null
        }
        Relationships: []
      }
      member_wallets: {
        Row: {
          contribution_balance: number
          emergency_contributions_total: number
          id: string
          joining_fee_balance: number
          member_user_id: string
          personal_loan_balance: number
          petrol_loan_balance: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contribution_balance?: number
          emergency_contributions_total?: number
          id?: string
          joining_fee_balance?: number
          member_user_id: string
          personal_loan_balance?: number
          petrol_loan_balance?: number
          updated_at?: string
        }
        Update: {
          contribution_balance?: number
          emergency_contributions_total?: number
          id?: string
          joining_fee_balance?: number
          member_user_id?: string
          personal_loan_balance?: number
          petrol_loan_balance?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      obligations: {
        Row: {
          amount_due_minor: number
          created_at: string
          cycle_id: string
          due_on: string
          id: string
          member_id: string
          organization_id: string
          status: Database["public"]["Enums"]["org_obligation_status"]
        }
        ComputedFields: never
        Insert: {
          amount_due_minor: number
          created_at?: string
          cycle_id: string
          due_on: string
          id?: string
          member_id: string
          organization_id: string
          status?: Database["public"]["Enums"]["org_obligation_status"]
        }
        Update: {
          amount_due_minor?: number
          created_at?: string
          cycle_id?: string
          due_on?: string
          id?: string
          member_id?: string
          organization_id?: string
          status?: Database["public"]["Enums"]["org_obligation_status"]
        }
        Relationships: [
          {
            foreignKeyName: "obligations_organization_id_cycle_id_fkey"
            columns: ["organization_id", "cycle_id"]
            isOneToOne: false
            referencedRelation: "cycles"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "obligations_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      org_loan_repayments: {
        Row: {
          amount_minor: number
          created_at: string
          id: string
          interest_minor: number
          loan_id: string
          organization_id: string
          paid_on: string
          principal_minor: number
          recorded_by: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          id?: string
          interest_minor: number
          loan_id: string
          organization_id: string
          paid_on?: string
          principal_minor: number
          recorded_by: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          id?: string
          interest_minor?: number
          loan_id?: string
          organization_id?: string
          paid_on?: string
          principal_minor?: number
          recorded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_loan_repayments_organization_id_loan_id_fkey"
            columns: ["organization_id", "loan_id"]
            isOneToOne: false
            referencedRelation: "org_loans"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      org_loans: {
        Row: {
          created_at: string
          created_by: string
          due_on: string
          id: string
          interest_rate_bps: number
          issued_on: string
          member_id: string
          organization_id: string
          principal_minor: number
          repaid_interest_minor: number
          repaid_principal_minor: number
          status: string
          total_interest_minor: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          due_on: string
          id?: string
          interest_rate_bps?: number
          issued_on?: string
          member_id: string
          organization_id: string
          principal_minor: number
          repaid_interest_minor?: number
          repaid_principal_minor?: number
          status?: string
          total_interest_minor?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          due_on?: string
          id?: string
          interest_rate_bps?: number
          issued_on?: string
          member_id?: string
          organization_id?: string
          principal_minor?: number
          repaid_interest_minor?: number
          repaid_principal_minor?: number
          status?: string
          total_interest_minor?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_loans_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      org_notifications: {
        Row: {
          created_at: string
          id: string
          kind: string
          organization_id: string | null
          payload: NonNullable<Json>
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          organization_id?: string | null
          payload?: NonNullable<Json>
          read_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          organization_id?: string | null
          payload?: NonNullable<Json>
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_payments: {
        Row: {
          amount_minor: number
          client_ref: string | null
          created_at: string
          id: string
          member_id: string
          method: Database["public"]["Enums"]["org_payment_method"]
          organization_id: string
          payer_name: string | null
          proof_path: string | null
          receipt_no: string | null
          recorded_by: string | null
          reference: string | null
          rejected_reason: string | null
          status: Database["public"]["Enums"]["org_payment_status"]
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          client_ref?: string | null
          created_at?: string
          id?: string
          member_id: string
          method: Database["public"]["Enums"]["org_payment_method"]
          organization_id: string
          payer_name?: string | null
          proof_path?: string | null
          receipt_no?: string | null
          recorded_by?: string | null
          reference?: string | null
          rejected_reason?: string | null
          status?: Database["public"]["Enums"]["org_payment_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount_minor?: number
          client_ref?: string | null
          created_at?: string
          id?: string
          member_id?: string
          method?: Database["public"]["Enums"]["org_payment_method"]
          organization_id?: string
          payer_name?: string | null
          proof_path?: string | null
          receipt_no?: string | null
          recorded_by?: string | null
          reference?: string | null
          rejected_reason?: string | null
          status?: Database["public"]["Enums"]["org_payment_status"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "org_payments_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      org_sequences: {
        Row: {
          name: string
          next_value: number
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          name: string
          next_value?: number
          organization_id: string
        }
        Update: {
          name?: string
          next_value?: number
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_sequences_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          created_by: string | null
          display_name: string
          id: string
          joined_at: string
          joining_fee_due_minor: number
          line_id: string | null
          organization_id: string
          phone: string | null
          profit_share_eligible: boolean
          role: Database["public"]["Enums"]["org_role"]
          slots: number
          status: Database["public"]["Enums"]["org_member_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          display_name?: string
          id?: string
          joined_at?: string
          joining_fee_due_minor?: number
          line_id?: string | null
          organization_id: string
          phone?: string | null
          profit_share_eligible?: boolean
          role?: Database["public"]["Enums"]["org_role"]
          slots?: number
          status?: Database["public"]["Enums"]["org_member_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_name?: string
          id?: string
          joined_at?: string
          joining_fee_due_minor?: number
          line_id?: string | null
          organization_id?: string
          phone?: string | null
          profit_share_eligible?: boolean
          role?: Database["public"]["Enums"]["org_role"]
          slots?: number
          status?: Database["public"]["Enums"]["org_member_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_line_id_fkey"
            columns: ["line_id"]
            isOneToOne: false
            referencedRelation: "lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_settings: {
        Row: {
          organization_id: string
          rules: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          organization_id: string
          rules?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          organization_id?: string
          rules?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          catch_up_freeze: boolean
          country: string
          created_at: string
          created_by: string
          currency: string
          id: string
          name: string
          register_privacy: string
          status: string
          template: Database["public"]["Enums"]["org_template"]
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          catch_up_freeze?: boolean
          country?: string
          created_at?: string
          created_by: string
          currency?: string
          id?: string
          name: string
          register_privacy?: string
          status?: string
          template: Database["public"]["Enums"]["org_template"]
          timezone?: string
          updated_at?: string
        }
        Update: {
          catch_up_freeze?: boolean
          country?: string
          created_at?: string
          created_by?: string
          currency?: string
          id?: string
          name?: string
          register_privacy?: string
          status?: string
          template?: Database["public"]["Enums"]["org_template"]
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_allocations: {
        Row: {
          amount_minor: number
          created_at: string
          id: string
          member_id: string
          obligation_id: string
          organization_id: string
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          id?: string
          member_id: string
          obligation_id: string
          organization_id: string
          payment_id: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          id?: string
          member_id?: string
          obligation_id?: string
          organization_id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "payment_allocations_organization_id_obligation_id_fkey"
            columns: ["organization_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "payment_allocations_organization_id_payment_id_fkey"
            columns: ["organization_id", "payment_id"]
            isOneToOne: false
            referencedRelation: "org_payments"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      payments: {
        Row: {
          base_amount: number
          cash_fee_amount: number
          created_at: string
          cycle_id: string | null
          emergency_total_amount: number
          id: string
          joining_fee_amount: number
          late_fine_amount: number
          member_user_id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          proof_file_url: string | null
          rejection_reason: string | null
          status: Database["public"]["Enums"]["payment_status"]
          submitted_at: string
          total_amount: number
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          base_amount?: number
          cash_fee_amount?: number
          created_at?: string
          cycle_id?: string | null
          emergency_total_amount?: number
          id?: string
          joining_fee_amount?: number
          late_fine_amount?: number
          member_user_id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          proof_file_url?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          submitted_at?: string
          total_amount: number
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          base_amount?: number
          cash_fee_amount?: number
          created_at?: string
          cycle_id?: string | null
          emergency_total_amount?: number
          id?: string
          joining_fee_amount?: number
          late_fine_amount?: number
          member_user_id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          proof_file_url?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          submitted_at?: string
          total_amount?: number
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "contribution_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_loan_activity: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          details: string | null
          id: string
          loan_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          details?: string | null
          id?: string
          loan_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          details?: string | null
          id?: string
          loan_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_loan_activity_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_loan_fund: {
        Row: {
          current_balance: number
          id: string
          last_updated: string
          low_balance_threshold: number
        }
        ComputedFields: never
        Insert: {
          current_balance?: number
          id?: string
          last_updated?: string
          low_balance_threshold?: number
        }
        Update: {
          current_balance?: number
          id?: string
          last_updated?: string
          low_balance_threshold?: number
        }
        Relationships: []
      }
      personal_loan_schedule: {
        Row: {
          created_at: string
          current_balance: number
          due_date: string
          id: string
          last_interest_applied_month: string | null
          loan_id: string
          member_user_id: string
          months_late: number
          original_amount: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_balance: number
          due_date: string
          id?: string
          last_interest_applied_month?: string | null
          loan_id: string
          member_user_id: string
          months_late?: number
          original_amount: number
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_balance?: number
          due_date?: string
          id?: string
          last_interest_applied_month?: string | null
          loan_id?: string
          member_user_id?: string
          months_late?: number
          original_amount?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_loan_schedule_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
        ]
      }
      petrol_fund: {
        Row: {
          current_balance: number
          id: string
          last_updated: string
          low_balance_threshold: number
        }
        ComputedFields: never
        Insert: {
          current_balance?: number
          id?: string
          last_updated?: string
          low_balance_threshold?: number
        }
        Update: {
          current_balance?: number
          id?: string
          last_updated?: string
          low_balance_threshold?: number
        }
        Relationships: []
      }
      petrol_loan_activity: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          details: string | null
          id: string
          loan_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          details?: string | null
          id?: string
          loan_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          details?: string | null
          id?: string
          loan_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "petrol_loan_activity_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
        ]
      }
      petrol_request_window: {
        Row: {
          active: boolean
          end_time: string
          id: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          end_time?: string
          id?: string
          start_time?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          end_time?: string
          id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_operator_requests: {
        Row: {
          id: string
          requested_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_operators: {
        Row: {
          granted_at: string
          granted_by: string | null
          operator_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          operator_role?: string
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          operator_role?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          locale: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          locale?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          locale?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rounds: {
        Row: {
          amount_minor: number
          created_at: string
          created_by: string
          frequency: string
          id: string
          kind: string
          name: string
          organization_id: string
          purpose: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          created_by: string
          frequency?: string
          id?: string
          kind: string
          name: string
          organization_id: string
          purpose?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          created_by?: string
          frequency?: string
          id?: string
          kind?: string
          name?: string
          organization_id?: string
          purpose?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rounds_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          id: string
          next_renewal_on: string | null
          organization_id: string
          plan_id: string | null
          seat_count: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          next_renewal_on?: string | null
          organization_id: string
          plan_id?: string | null
          seat_count?: number
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          next_renewal_on?: string | null
          organization_id?: string
          plan_id?: string | null
          seat_count?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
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
          role?: Database["public"]["Enums"]["app_role"]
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
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          member_user_id: string
          reference_id: string | null
          transaction_type: Database["public"]["Enums"]["wallet_transaction_type"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          member_user_id: string
          reference_id?: string | null
          transaction_type: Database["public"]["Enums"]["wallet_transaction_type"]
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          member_user_id?: string
          reference_id?: string | null
          transaction_type?: Database["public"]["Enums"]["wallet_transaction_type"]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accrue_personal_loan_interest: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      activate_organization: { Args: { p_org: string }; Returns: undefined }
      add_manual_petrol_to_personal: {
        Args: {
          _amount: number
          _member_user_id: string
          _note?: string
          _rate?: number
        }
        Returns: Json
      }
      add_member: {
        Args: {
          p_joined_on?: string
          p_name: string
          p_organization: string
          p_phone?: string
        }
        Returns: string
      }
      approve_join_request: {
        Args: { p_line?: string; p_request: string }
        Returns: string
      }
      archive_document: {
        Args: { p_document: string; p_organization: string }
        Returns: undefined
      }
      archive_organization: { Args: { p_org: string }; Returns: undefined }
      assign_line: {
        Args: { p_line: string; p_member: string; p_organization: string }
        Returns: undefined
      }
      assign_role: {
        Args: {
          p_member: string
          p_organization: string
          p_role: Database["public"]["Enums"]["org_role"]
        }
        Returns: undefined
      }
      assign_subscription: {
        Args: {
          p_next_renewal_on?: string
          p_org: string
          p_plan: string
          p_seat_count: number
        }
        Returns: undefined
      }
      backfill_personal_loan_interest: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      claim_ownership: { Args: { p_organization: string }; Returns: undefined }
      close_funeral_event: {
        Args: { p_event: string; p_organization: string }
        Returns: undefined
      }
      close_round: {
        Args: { p_organization: string; p_round: string }
        Returns: undefined
      }
      create_document: {
        Args: {
          p_content?: string
          p_kind: string
          p_organization: string
          p_title: string
        }
        Returns: string
      }
      create_invitation: {
        Args: {
          p_days?: number
          p_max_uses?: number
          p_organization: string
          p_role?: Database["public"]["Enums"]["org_role"]
        }
        Returns: string
      }
      create_line: {
        Args: { p_name: string; p_organization: string }
        Returns: string
      }
      create_organization: {
        Args: {
          p_country: string
          p_currency: string
          p_name: string
          p_template: Database["public"]["Enums"]["org_template"]
          p_timezone: string
        }
        Returns: string
      }
      create_round: {
        Args: {
          p_amount_minor?: number
          p_frequency?: string
          p_kind: string
          p_name: string
          p_organization: string
          p_purpose?: string
        }
        Returns: string
      }
      detach_deleted_users: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      disburse_funeral_funds: {
        Args: {
          p_amount_minor: number
          p_event: string
          p_organization: string
          p_recipient_name: string
          p_reference?: string
        }
        Returns: undefined
      }
      disburse_to_member: {
        Args: {
          p_amount_minor: number
          p_channel?: string
          p_member: string
          p_organization: string
          p_reference?: string
          p_round?: string
        }
        Returns: {
          receipt_no: string
        }[]
      }
      distribute_profit: {
        Args: { p_organization: string }
        Returns: {
          distributed_minor: number
          member_count: number
        }[]
      }
      event_register: {
        Args: { p_event: string; p_organization: string }
        Returns: {
          amount_minor: number
          display_name: string
          last_paid_at: string
          line_id: string
          line_name: string
          member_id: string
          phone: string
        }[]
      }
      funeral_event_lines: {
        Args: { p_event: string; p_organization: string }
        Returns: {
          collected_minor: number
          line_id: string
          line_name: string
          member_count: number
          paid_count: number
        }[]
      }
      funeral_event_summary: {
        Args: { p_event: string; p_organization: string }
        Returns: {
          paid_members: number
          total_collected_minor: number
          total_disbursed_minor: number
          total_members: number
        }[]
      }
      get_group_rules: {
        Args: { p_organization: string }
        Returns: {
          amount_per_member_minor: number
          beneficiary_required: boolean
          benefit_minor: number
          cycle_frequency: string
          due_day: number
          funeral_benefit_minor: number
          funeral_waiting_period_days: number
          grace_days: number
          joining_fee_enabled: boolean
          joining_fee_minor: number
          late_penalty_minor: number
          loan_interest_model: string
          loan_late_penalty_minor: number
          max_loan_pct_bps: number
          max_loan_term_days: number
        }[]
      }
      get_member_statement: {
        Args: { _user_id: string }
        Returns: {
          amount: number
          description: string
          entry_date: string
          entry_type: string
          loan_balance: number
          savings_balance: number
        }[]
      }
      get_public_funeral_event: {
        Args: { p_token: string }
        Returns: {
          deadline_at: string
          deceased_name: string
          deposit_instructions: string
          family_contact_name: string
          family_contact_phone: string
          notice_text: string
          paid_members: number
          society_name: string
          status: string
          target_per_member_minor: number
          title: string
          total_collected_minor: number
          total_members: number
        }[]
      }
      has_any_admin_role: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_payments: {
        Args: { p_organization: string; p_payments: Json }
        Returns: {
          message: string
          ok: boolean
          receipt_no: string
          row_no: number
        }[]
      }
      import_roster: {
        Args: { p_organization: string; p_roster: Json }
        Returns: {
          member_id: string
          message: string
          ok: boolean
          row_no: number
        }[]
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_member_or_admin: { Args: { _user_id: string }; Returns: boolean }
      issue_loan: {
        Args: {
          p_channel?: string
          p_due_on: string
          p_interest_rate_bps: number
          p_member: string
          p_organization: string
          p_principal_minor: number
        }
        Returns: string
      }
      join_organization: { Args: { p_token: string }; Returns: string }
      list_billing_plans: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          max_members: number
          min_members: number
          name: string
          price_minor: number
        }[]
      }
      list_documents: {
        Args: { p_organization: string }
        Returns: {
          content: string
          id: string
          kind: string
          status: string
          title: string
          updated_at: string
          version: number
        }[]
      }
      list_invoices: {
        Args: { p_org?: string }
        Returns: {
          amount_minor: number
          created_at: string
          due_on: string
          id: string
          organization_id: string
          organization_name: string
          paid_on: string
          reference: string
          status: string
          subscription_id: string
        }[]
      }
      list_lines: {
        Args: { p_organization: string }
        Returns: {
          id: string
          member_count: number
          name: string
        }[]
      }
      list_rounds: {
        Args: { p_organization: string }
        Returns: {
          amount_minor: number
          frequency: string
          id: string
          kind: string
          name: string
          purpose: string
          status: string
        }[]
      }
      list_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          next_renewal_on: string
          organization_id: string
          organization_name: string
          plan_id: string
          plan_name: string
          seat_count: number
          status: string
        }[]
      }
      loan_history: {
        Args: { p_loan: string; p_organization: string }
        Returns: {
          amount_minor: number
          event_date: string
          interest_minor: number
          kind: string
          memo: string
          principal_minor: number
        }[]
      }
      mark_invoice_paid: { Args: { p_invoice: string }; Returns: undefined }
      mark_loan_defaulted: {
        Args: { p_loan: string; p_organization: string }
        Returns: undefined
      }
      member_activity: {
        Args: { p_from?: string; p_organization: string; p_to?: string }
        Returns: {
          activity_date: string
          amount_minor: number
          direction: string
          kind: string
          proof_available: boolean
          receipt_no: string
        }[]
      }
      member_catch_up: {
        Args: { p_organization: string }
        Returns: {
          amount_due_minor: number
          cycle_sequence: number
          due_on: string
          outstanding_minor: number
          paid_minor: number
        }[]
      }
      member_credit_tier: {
        Args: { p_member: string; p_organization: string }
        Returns: string
      }
      member_register: {
        Args: { p_organization: string }
        Returns: {
          amount_due_minor: number
          cycle_id: string
          cycle_sequence: number
          display_name: string
          due_on: string
          joined_at: string
          line_id: string
          line_name: string
          member_id: string
          phone: string
          status: string
        }[]
      }
      member_statement: {
        Args: { p_organization: string }
        Returns: {
          advance_credit_minor: number
          arrears_minor: number
          contributions_minor: number
          interest_outstanding_minor: number
          loan_due_on: string
          loan_is_overdue: boolean
          loan_status: string
          principal_outstanding_minor: number
          savings_balance_minor: number
          up_to_date: boolean
        }[]
      }
      migrate_petrol_loan_to_personal: {
        Args: { _petrol_loan_id: string; _reason?: string }
        Returns: Json
      }
      my_groups_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          benefit_minor: number
          catch_up_freeze: boolean
          open_events: number
          organization_id: string
          organization_name: string
          role: string
          savings_minor: number
          status: string
          template: string
          weeks_behind: number
        }[]
      }
      officer_overview: {
        Args: { p_organization: string }
        Returns: {
          arrears_total_minor: number
          catch_up_freeze: boolean
          collected_this_cycle_minor: number
          open_events: number
          verify_queue: number
        }[]
      }
      open_cycle: {
        Args: {
          p_amount_minor: number
          p_due_on: string
          p_ends_on?: string
          p_organization: string
          p_sequence?: number
          p_starts_on: string
        }
        Returns: string
      }
      open_funeral_event: {
        Args: {
          p_deadline?: string
          p_deceased_name: string
          p_family_contact_name?: string
          p_family_contact_phone?: string
          p_kind?: string
          p_notice_text?: string
          p_organization: string
          p_subkind?: string
          p_target_minor: number
          p_title: string
        }
        Returns: string
      }
      operator_tenant_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          country: string
          id: string
          last_activity_at: string
          name: string
          plan_name: string
          seat_count: number
          status: string
          subscription_status: string
          template: string
        }[]
      }
      organization_setup: {
        Args: { p_organization: string }
        Returns: {
          committee_assigned: boolean
          cycle_count: number
          event_count: number
          line_count: number
          member_count: number
          register_privacy: string
          template: Database["public"]["Enums"]["org_template"]
        }[]
      }
      platform_grant_operator: { Args: { p_user: string }; Returns: undefined }
      platform_list_operator_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          requested_at: string
          status: string
          user_id: string
        }[]
      }
      platform_list_operators: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          granted_at: string
          operator_role: string
          user_id: string
        }[]
      }
      platform_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          members: number
          open_cycles: number
          organizations: number
          pending_requests: number
          verified_amount_minor: number
          verified_payments: number
        }[]
      }
      platform_request_operator: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      platform_review_operator_request: {
        Args: { p_approve: boolean; p_request: string }
        Returns: undefined
      }
      platform_revoke_operator: { Args: { p_user: string }; Returns: undefined }
      profit_earned: {
        Args: { p_organization: string }
        Returns: {
          bank_interest_minor: number
          interest_minor: number
          penalties_minor: number
          total_minor: number
        }[]
      }
      recalculate_wallet_balance: {
        Args: { _member_user_id: string }
        Returns: undefined
      }
      record_funeral_contribution: {
        Args: {
          p_amount_minor: number
          p_channel?: string
          p_event: string
          p_member: string
          p_organization: string
          p_paid_by?: string
          p_paid_on?: string
          p_reference?: string
        }
        Returns: {
          receipt_no: string
        }[]
      }
      record_invoice: {
        Args: {
          p_amount_minor: number
          p_due_on?: string
          p_org: string
          p_reference?: string
        }
        Returns: string
      }
      record_joining_fee: {
        Args: { p_channel?: string; p_member: string; p_organization: string }
        Returns: {
          receipt_no: string
        }[]
      }
      record_loan_penalty: {
        Args: {
          p_loan: string
          p_memo?: string
          p_organization: string
          p_penalty_minor: number
        }
        Returns: undefined
      }
      record_loan_repayment: {
        Args: {
          p_amount_minor: number
          p_channel?: string
          p_interest_minor: number
          p_loan: string
          p_organization: string
          p_principal_minor: number
        }
        Returns: {
          receipt_no: string
        }[]
      }
      record_payment: {
        Args: {
          p_amount_minor: number
          p_member: string
          p_method?: Database["public"]["Enums"]["org_payment_method"]
          p_organization: string
          p_paid_on?: string
          p_reference?: string
        }
        Returns: {
          receipt_no: string
        }[]
      }
      reinstate_member: {
        Args: { p_member: string; p_organization: string }
        Returns: undefined
      }
      reject_join_request: {
        Args: { p_reason: string; p_request: string }
        Returns: undefined
      }
      reject_payment: {
        Args: { p_payment: string; p_reason: string }
        Returns: undefined
      }
      request_join: { Args: { p_organization: string }; Returns: string }
      set_catch_up_freeze: {
        Args: { p_frozen: boolean; p_organization: string }
        Returns: undefined
      }
      set_group_rules: {
        Args: {
          p_amount_per_member_minor: number
          p_beneficiary_required: boolean
          p_benefit_minor: number
          p_cycle_frequency: string
          p_due_day: number
          p_funeral_benefit_minor?: number
          p_funeral_waiting_period_days?: number
          p_grace_days: number
          p_joining_fee_enabled?: boolean
          p_joining_fee_minor?: number
          p_late_penalty_minor: number
          p_loan_interest_model?: string
          p_loan_late_penalty_minor?: number
          p_max_loan_pct_bps?: number
          p_max_loan_term_days?: number
          p_organization: string
        }
        Returns: undefined
      }
      set_member_slots: {
        Args: { p_member: string; p_organization: string; p_slots: number }
        Returns: undefined
      }
      set_operator_role: {
        Args: { p_role: string; p_user: string }
        Returns: undefined
      }
      set_register_privacy: {
        Args: { p_mode: string; p_organization: string }
        Returns: undefined
      }
      settle_loan_from_savings: {
        Args: { p_loan: string; p_organization: string }
        Returns: {
          offset_minor: number
          remaining_principal_minor: number
          waived_interest_minor: number
        }[]
      }
      settle_member_exit: {
        Args: {
          p_channel?: string
          p_member: string
          p_offset_loan?: boolean
          p_open_funeral_event?: boolean
          p_organization: string
          p_reason: string
        }
        Returns: {
          payout_minor: number
          receipt_no: string
        }[]
      }
      signed_proof_url: {
        Args: { p_organization: string; p_payment: string }
        Returns: {
          path: string
        }[]
      }
      statement_export: {
        Args: { p_from?: string; p_organization: string; p_to?: string }
        Returns: {
          contributions_minor: number
          display_name: string
          line_name: string
          member_id: string
          payouts_minor: number
          savings_minor: number
        }[]
      }
      submit_payment: {
        Args: {
          p_amount_minor: number
          p_method: Database["public"]["Enums"]["org_payment_method"]
          p_organization: string
          p_payer_name?: string
          p_proof_path?: string
          p_reference?: string
        }
        Returns: string
      }
      suspend_member: {
        Args: { p_member: string; p_organization: string }
        Returns: undefined
      }
      suspend_organization: { Args: { p_org: string }; Returns: undefined }
      transfer_ownership: {
        Args: { p_new_owner: string; p_organization: string }
        Returns: undefined
      }
      treasurer_arrears_register: {
        Args: { p_cycle?: string; p_organization: string }
        Returns: {
          full_name: string
          line_id: string
          line_name: string
          member_id: string
          missed_cycles_count: number
          slots: number
          total_arrears_minor: number
          unpaid_cycle_sequences: string[]
        }[]
      }
      treasurer_audit: {
        Args: { p_limit?: number; p_organization: string }
        Returns: {
          action: string
          actor_user_id: string
          after: Json
          created_at: string
          entity: string
          entity_id: string
        }[]
      }
      treasurer_cash_book: {
        Args: { p_organization: string }
        Returns: {
          account_code: string
          credit_minor: number
          debit_minor: number
          entry_date: string
          memo: string
        }[]
      }
      treasurer_outstanding_loans: {
        Args: { p_organization: string }
        Returns: {
          display_name: string
          due_on: string
          loan_id: string
          principal_minor: number
          remaining_interest_minor: number
          remaining_principal_minor: number
          repaid_interest_minor: number
          repaid_principal_minor: number
          status: string
          total_interest_minor: number
        }[]
      }
      treasurer_trial_balance: {
        Args: { p_organization: string }
        Returns: {
          balance_minor: number
          code: string
          credit_minor: number
          debit_minor: number
          name: string
          type: Database["public"]["Enums"]["account_type"]
        }[]
      }
      verify_payment: {
        Args: { p_allocations?: Json; p_entry_date?: string; p_payment: string }
        Returns: {
          entry_id: string
          receipt_no: string
        }[]
      }
      write_off_loan: {
        Args: { p_loan: string; p_organization: string }
        Returns: {
          recovered_from_savings_minor: number
          written_off_minor: number
        }[]
      }
    }
    Enums: {
      account_type: "asset" | "liability" | "equity" | "income" | "expense"
      app_role:
        | "member"
        | "admin"
        | "super_admin"
        | "emergency_admin"
        | "petrol_loan_admin"
        | "personal_loan_admin"
        | "accident_admin"
        | "funeral_admin"
      emergency_due_status: "unpaid" | "paid" | "partially_paid" | "overdue"
      emergency_event_status: "active" | "closed"
      emergency_type:
        | "funeral"
        | "accident"
        | "loss_of_member"
        | "loss_of_beneficiary"
      invitation_status: "pending" | "accepted" | "revoked" | "expired"
      journal_status: "posted" | "reversed"
      ledger_transaction_type:
        | "joining_fee"
        | "weekly_contribution"
        | "petrol_loan_issued"
        | "petrol_loan_repayment"
        | "personal_loan_issued"
        | "personal_loan_repayment"
        | "emergency_contribution"
        | "late_fee"
        | "cash_fee"
      loan_status:
        | "pending"
        | "approved"
        | "rejected"
        | "requested"
        | "under_review"
        | "disbursed"
        | "repaid"
      loan_type: "petrol" | "personal"
      member_status: "pending" | "active" | "suspended" | "exited"
      org_cycle_status: "open" | "closed"
      org_member_status:
        | "active"
        | "suspended"
        | "left"
        | "resigned"
        | "deceased"
        | "expelled"
      org_obligation_status: "open" | "paid" | "waived"
      org_payment_method: "bank" | "mobile_money" | "cash"
      org_payment_status: "submitted" | "verified" | "rejected"
      org_role:
        | "owner"
        | "treasurer"
        | "verifier"
        | "member"
        | "chairperson"
        | "vice_chairperson"
        | "secretary"
        | "vice_secretary"
        | "vice_treasurer"
        | "committee_member"
      org_template: "contribution_pool" | "burial_society" | "village_funeral"
      payment_method: "eft" | "cash_atm"
      payment_status:
        | "submitted"
        | "pending_verification"
        | "verified"
        | "rejected"
        | "withdrawn"
      wallet_transaction_type:
        | "joining_fee_payment"
        | "weekly_contribution"
        | "petrol_loan_issued"
        | "petrol_loan_repayment"
        | "personal_loan_issued"
        | "personal_loan_repayment"
        | "funeral_contribution"
        | "accident_contribution"
        | "emergency_contribution"
        | "late_fee"
        | "cash_fee"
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
      account_type: ["asset", "liability", "equity", "income", "expense"],
      app_role: [
        "member",
        "admin",
        "super_admin",
        "emergency_admin",
        "petrol_loan_admin",
        "personal_loan_admin",
        "accident_admin",
        "funeral_admin",
      ],
      emergency_due_status: ["unpaid", "paid", "partially_paid", "overdue"],
      emergency_event_status: ["active", "closed"],
      emergency_type: [
        "funeral",
        "accident",
        "loss_of_member",
        "loss_of_beneficiary",
      ],
      invitation_status: ["pending", "accepted", "revoked", "expired"],
      journal_status: ["posted", "reversed"],
      ledger_transaction_type: [
        "joining_fee",
        "weekly_contribution",
        "petrol_loan_issued",
        "petrol_loan_repayment",
        "personal_loan_issued",
        "personal_loan_repayment",
        "emergency_contribution",
        "late_fee",
        "cash_fee",
      ],
      loan_status: [
        "pending",
        "approved",
        "rejected",
        "requested",
        "under_review",
        "disbursed",
        "repaid",
      ],
      loan_type: ["petrol", "personal"],
      member_status: ["pending", "active", "suspended", "exited"],
      org_cycle_status: ["open", "closed"],
      org_member_status: [
        "active",
        "suspended",
        "left",
        "resigned",
        "deceased",
        "expelled",
      ],
      org_obligation_status: ["open", "paid", "waived"],
      org_payment_method: ["bank", "mobile_money", "cash"],
      org_payment_status: ["submitted", "verified", "rejected"],
      org_role: [
        "owner",
        "treasurer",
        "verifier",
        "member",
        "chairperson",
        "vice_chairperson",
        "secretary",
        "vice_secretary",
        "vice_treasurer",
        "committee_member",
      ],
      org_template: ["contribution_pool", "burial_society", "village_funeral"],
      payment_method: ["eft", "cash_atm"],
      payment_status: [
        "submitted",
        "pending_verification",
        "verified",
        "rejected",
        "withdrawn",
      ],
      wallet_transaction_type: [
        "joining_fee_payment",
        "weekly_contribution",
        "petrol_loan_issued",
        "petrol_loan_repayment",
        "personal_loan_issued",
        "personal_loan_repayment",
        "funeral_contribution",
        "accident_contribution",
        "emergency_contribution",
        "late_fee",
        "cash_fee",
      ],
    },
  },
} as const
