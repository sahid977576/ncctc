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
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          whatsapp_phone?: string | null
        }
        Update: {
          email?: string
          whatsapp_phone?: string | null
        }
        Relationships: []
      }
      attendance: {
        Row: {
          amount: number
          check_in_at: string | null
          check_out_at: string | null
          contractor_id: string
          created_at: string
          created_by: string | null
          day_value: number
          id: string
          note: string | null
          overtime_hours: number
          project_id: string | null
          rate_applied: number
          source: string
          status: string
          verified_by: string | null
          work_date: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          check_in_at?: string | null
          check_out_at?: string | null
          contractor_id: string
          created_at?: string
          created_by?: string | null
          day_value?: number
          id?: string
          note?: string | null
          overtime_hours?: number
          project_id?: string | null
          rate_applied?: number
          source?: string
          status: string
          verified_by?: string | null
          work_date: string
          worker_id: string
        }
        Update: {
          amount?: number
          check_in_at?: string | null
          check_out_at?: string | null
          contractor_id?: string
          created_at?: string
          created_by?: string | null
          day_value?: number
          id?: string
          note?: string | null
          overtime_hours?: number
          project_id?: string | null
          rate_applied?: number
          source?: string
          status?: string
          verified_by?: string | null
          work_date?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_project_id_contractor_id_fkey"
            columns: ["project_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "contractor_id"]
          },
          {
            foreignKeyName: "attendance_worker_id_contractor_id_fkey"
            columns: ["worker_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "contractor_id"]
          },
        ]
      }
      attendance_corrections: {
        Row: {
          contractor_id: string
          created_at: string
          id: string
          note: string | null
          requested_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          work_date: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          contractor_id: string
          created_at?: string
          id?: string
          note?: string | null
          requested_status: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          work_date: string
          worker_id: string
        }
        Update: {
          contractor_id?: string
          created_at?: string
          id?: string
          note?: string | null
          requested_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          work_date?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_corrections_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_corrections_worker_id_contractor_id_fkey"
            columns: ["worker_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "contractor_id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          contractor_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          new_data: Json | null
          old_data: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          contractor_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          contractor_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          contractor_id: string
          created_at: string
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contractor_id: string
          created_at?: string
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          contractor_id?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
          status?: string
        }
        Relationships: []
      }
      contractors: {
        Row: {
          address: string | null
          business_name: string
          created_at: string
          email: string | null
          id: string
          owner_name: string
          owner_user_id: string
          phone: string | null
          plan_code: string
          plan_expires_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          business_name: string
          created_at?: string
          email?: string | null
          id?: string
          owner_name?: string
          owner_user_id: string
          phone?: string | null
          plan_code?: string
          plan_expires_at?: string | null
          status?: string
        }
        Update: {
          address?: string | null
          business_name?: string
          created_at?: string
          email?: string | null
          id?: string
          owner_name?: string
          owner_user_id?: string
          phone?: string | null
          plan_code?: string
          plan_expires_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contractors_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["code"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          contractor_id: string
          created_at: string
          created_by: string | null
          expense_date: string
          id: string
          method: string
          notes: string | null
          project_id: string | null
          reversal_of: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          contractor_id: string
          created_at?: string
          created_by?: string | null
          expense_date?: string
          id?: string
          method?: string
          notes?: string | null
          project_id?: string | null
          reversal_of?: string | null
        }
        Update: {
          amount?: number
          category?: string
          contractor_id?: string
          created_at?: string
          created_by?: string | null
          expense_date?: string
          id?: string
          method?: string
          notes?: string | null
          project_id?: string | null
          reversal_of?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_project_id_contractor_id_fkey"
            columns: ["project_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "contractor_id"]
          },
          {
            foreignKeyName: "expenses_reversal_of_fkey"
            columns: ["reversal_of"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      files: {
        Row: {
          contractor_id: string
          created_at: string
          drive_file_id: string
          id: string
          kind: string
          mime_type: string
          name: string
          size_bytes: number
          uploaded_by: string
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          contractor_id: string
          created_at?: string
          drive_file_id: string
          id?: string
          kind: string
          mime_type: string
          name: string
          size_bytes: number
          uploaded_by: string
          worker_id?: string | null
        }
        Update: {
          contractor_id?: string
          created_at?: string
          drive_file_id?: string
          id?: string
          kind?: string
          mime_type?: string
          name?: string
          size_bytes?: number
          uploaded_by?: string
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "files_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "files_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id"]
          },
        ]
      }
      login_codes: {
        Row: {
          attempts: number
          channel: string
          code_hash: string
          consumed_at: string | null
          created_at: string
          destination: string
          expires_at: string
          id: string
          subject_id: string
          subject_kind: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          channel: string
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          destination: string
          expires_at: string
          id: string
          subject_id: string
          subject_kind: string
        }
        Update: {
          attempts?: number
          channel?: string
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          destination?: string
          expires_at?: string
          id?: string
          subject_id?: string
          subject_kind?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          contractor_id: string | null
          created_at: string
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          contractor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          contractor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          category: string
          contractor_id: string
          created_at: string
          created_by: string | null
          id: string
          method: string
          notes: string | null
          payment_date: string
          previous_balance: number
          project_id: string | null
          reference: string | null
          remaining_balance: number
          request_id: string
          reversal_of: string | null
          txn_code: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          contractor_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          notes?: string | null
          payment_date?: string
          previous_balance?: number
          project_id?: string | null
          reference?: string | null
          remaining_balance?: number
          request_id?: string
          reversal_of?: string | null
          txn_code: string
          worker_id: string
        }
        Update: {
          amount?: number
          category?: string
          contractor_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          notes?: string | null
          payment_date?: string
          previous_balance?: number
          project_id?: string | null
          reference?: string | null
          remaining_balance?: number
          request_id?: string
          reversal_of?: string | null
          txn_code?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_project_id_contractor_id_fkey"
            columns: ["project_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "contractor_id"]
          },
          {
            foreignKeyName: "payments_reversal_of_fkey"
            columns: ["reversal_of"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_worker_id_contractor_id_fkey"
            columns: ["worker_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "contractor_id"]
          },
        ]
      }
      plans: {
        Row: {
          advanced_reports: boolean
          code: string
          max_projects: number | null
          max_team_members: number | null
          max_workers: number | null
          name: string
          price_monthly: number
          sort_order: number
          storage_mb: number | null
        }
        ComputedFields: never
        Insert: {
          advanced_reports?: boolean
          code: string
          max_projects?: number | null
          max_team_members?: number | null
          max_workers?: number | null
          name: string
          price_monthly?: number
          sort_order?: number
          storage_mb?: number | null
        }
        Update: {
          advanced_reports?: boolean
          code?: string
          max_projects?: number | null
          max_team_members?: number | null
          max_workers?: number | null
          name?: string
          price_monthly?: number
          sort_order?: number
          storage_mb?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          language: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          language?: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          language?: string
          phone?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          client_id: string | null
          contractor_id: string
          created_at: string
          end_date: string | null
          id: string
          location: string | null
          name: string
          notes: string | null
          start_date: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          contractor_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          location?: string | null
          name: string
          notes?: string | null
          start_date?: string | null
          status?: string
        }
        Update: {
          client_id?: string | null
          contractor_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          location?: string | null
          name?: string
          notes?: string | null
          start_date?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_contractor_id_fkey"
            columns: ["client_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id", "contractor_id"]
          },
          {
            foreignKeyName: "projects_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      razorpay_plans: {
        Row: {
          created_at: string
          id: string
          mode: string
          plan_code: string
          price_monthly: number
          razorpay_plan_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode: string
          plan_code: string
          price_monthly: number
          razorpay_plan_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          plan_code?: string
          price_monthly?: number
          razorpay_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "razorpay_plans_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["code"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_cycle_end: boolean
          contractor_id: string
          created_at: string
          created_by: string
          current_end: string | null
          id: string
          mode: string
          plan_code: string
          razorpay_plan_id: string
          razorpay_subscription_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_cycle_end?: boolean
          contractor_id: string
          created_at?: string
          created_by: string
          current_end?: string | null
          id?: string
          mode: string
          plan_code: string
          razorpay_plan_id: string
          razorpay_subscription_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cancel_at_cycle_end?: boolean
          contractor_id?: string
          created_at?: string
          created_by?: string
          current_end?: string | null
          id?: string
          mode?: string
          plan_code?: string
          razorpay_plan_id?: string
          razorpay_subscription_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["code"]
          },
        ]
      }
      team_members: {
        Row: {
          contractor_id: string
          created_at: string
          designation: string | null
          email: string
          id: string
          joining_date: string | null
          must_change_password: boolean
          name: string
          permissions: NonNullable<Json>
          phone: string | null
          role: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contractor_id: string
          created_at?: string
          designation?: string | null
          email: string
          id?: string
          joining_date?: string | null
          must_change_password?: boolean
          name: string
          permissions?: NonNullable<Json>
          phone?: string | null
          role?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          contractor_id?: string
          created_at?: string
          designation?: string | null
          email?: string
          id?: string
          joining_date?: string | null
          must_change_password?: boolean
          name?: string
          permissions?: NonNullable<Json>
          phone?: string | null
          role?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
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
      verified_sessions: {
        Row: {
          created_at: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          created_at: string
          delivered_at: string | null
          error: Json | null
          failed_at: string | null
          id: string
          kind: string
          read_at: string | null
          sent_at: string | null
          status: string
          to_phone: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered_at?: string | null
          error?: Json | null
          failed_at?: string | null
          id?: string
          kind: string
          read_at?: string | null
          sent_at?: string | null
          status?: string
          to_phone: string
          wa_message_id?: string | null
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          error?: Json | null
          failed_at?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          sent_at?: string | null
          status?: string
          to_phone?: string
          wa_message_id?: string | null
        }
        Relationships: []
      }
      whatsapp_status_events: {
        Row: {
          errors: Json | null
          id: string
          received_at: string
          recipient: string | null
          status: string
          status_at: string
          wa_message_id: string
        }
        ComputedFields: never
        Insert: {
          errors?: Json | null
          id?: string
          received_at?: string
          recipient?: string | null
          status: string
          status_at: string
          wa_message_id: string
        }
        Update: {
          errors?: Json | null
          id?: string
          received_at?: string
          recipient?: string | null
          status?: string
          status_at?: string
          wa_message_id?: string
        }
        Relationships: []
      }
      whatsapp_webhook_events: {
        Row: {
          attempts: number
          delivery_id: string
          event: string
          id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          delivery_id: string
          event: string
          id?: string
          next_attempt_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Update: {
          attempts?: number
          delivery_id?: string
          event?: string
          id?: string
          next_attempt_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Relationships: []
      }
      work_adjustments: {
        Row: {
          adj_date: string
          amount: number
          contractor_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          note: string | null
          project_id: string | null
          status: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          adj_date?: string
          amount: number
          contractor_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          note?: string | null
          project_id?: string | null
          status?: string
          worker_id: string
        }
        Update: {
          adj_date?: string
          amount?: number
          contractor_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          note?: string | null
          project_id?: string | null
          status?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_adjustments_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_adjustments_project_id_contractor_id_fkey"
            columns: ["project_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "contractor_id"]
          },
          {
            foreignKeyName: "work_adjustments_worker_id_contractor_id_fkey"
            columns: ["worker_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "contractor_id"]
          },
        ]
      }
      worker_project_assignments: {
        Row: {
          assigned_at: string
          contractor_id: string
          id: string
          project_id: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          contractor_id: string
          id?: string
          project_id: string
          worker_id: string
        }
        Update: {
          assigned_at?: string
          contractor_id?: string
          id?: string
          project_id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_project_assignments_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_project_assignments_project_id_contractor_id_fkey"
            columns: ["project_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "contractor_id"]
          },
          {
            foreignKeyName: "worker_project_assignments_worker_id_contractor_id_fkey"
            columns: ["worker_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "contractor_id"]
          },
        ]
      }
      worker_rate_history: {
        Row: {
          contractor_id: string
          created_at: string
          effective_from: string
          id: string
          rate: number
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          contractor_id: string
          created_at?: string
          effective_from: string
          id?: string
          rate: number
          worker_id: string
        }
        Update: {
          contractor_id?: string
          created_at?: string
          effective_from?: string
          id?: string
          rate?: number
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_rate_history_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_rate_history_worker_id_contractor_id_fkey"
            columns: ["worker_id", "contractor_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["id", "contractor_id"]
          },
        ]
      }
      workers: {
        Row: {
          address: string | null
          contractor_id: string
          created_at: string
          daily_rate: number
          id: string
          joining_date: string
          login_id: string | null
          name: string
          phone: string | null
          photo_url: string | null
          status: string
          user_id: string | null
          worker_code: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contractor_id: string
          created_at?: string
          daily_rate?: number
          id?: string
          joining_date?: string
          login_id?: string | null
          name: string
          phone?: string | null
          photo_url?: string | null
          status?: string
          user_id?: string | null
          worker_code?: string
        }
        Update: {
          address?: string | null
          contractor_id?: string
          created_at?: string
          daily_rate?: number
          id?: string
          joining_date?: string
          login_id?: string | null
          name?: string
          phone?: string | null
          photo_url?: string | null
          status?: string
          user_id?: string | null
          worker_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "workers_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_name: string
          contractor_id: string
          created_at: string
          email: string
          has_login: boolean
          id: string
          issue: string
          kind: string
          name: string
          phone: string
          role: string
          status: string
        }[]
      }
      admin_contractor_impact: { Args: { p_id: string }; Returns: Json }
      admin_contractors: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_name: string
          created_at: string
          email: string
          id: string
          owner_name: string
          phone: string
          plan_code: string
          plan_expires_at: string
          project_count: number
          status: string
          worker_count: number
        }[]
      }
      admin_delete_contractor: {
        Args: { p_actor: string; p_id: string }
        Returns: string[]
      }
      admin_set_contractor: {
        Args: {
          p_expires: string
          p_id: string
          p_plan: string
          p_status: string
        }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      apply_whatsapp_statuses: { Args: { p_id: string }; Returns: undefined }
      contractor_impact: { Args: { p_id: string }; Returns: Json }
      current_contractor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      current_worker_id: { Args: Record<PropertyKey, never>; Returns: string }
      daily_labour: {
        Args: { p_from: string; p_to: string }
        Returns: {
          labour_amount: number
          present_count: number
          total_days: number
          work_date: string
        }[]
      }
      find_login_by_phone: {
        Args: { p_last10: string }
        Returns: {
          email: string
          id: string
          kind: string
          name: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      owned_contractor_id: { Args: Record<PropertyKey, never>; Returns: string }
      phone_last10: { Args: { p: string }; Returns: string }
      project_summaries: {
        Args: Record<PropertyKey, never>
        Returns: {
          expenses: number
          labour_amount: number
          paid: number
          project_id: string
          worker_count: number
        }[]
      }
      session_verified: { Args: Record<PropertyKey, never>; Returns: boolean }
      staff_can: { Args: { p: string }; Returns: boolean }
      worker_due: { Args: { p_worker: string }; Returns: number }
      worker_summaries: {
        Args: { p_from?: string; p_project?: string; p_to?: string }
        Returns: {
          adjustments: number
          advance: number
          daily_rate: number
          due: number
          home_final: number
          home_next: number
          home_paid: number
          labour_amount: number
          other_paid: number
          total_days: number
          total_paid: number
          travel: number
          worker_code: string
          worker_id: string
          worker_name: string
          worker_status: string
        }[]
      }
      worker_update_profile: {
        Args: { p_address: string; p_phone: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "super_admin" | "contractor" | "team_member" | "worker"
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
      app_role: ["super_admin", "contractor", "team_member", "worker"],
    },
  },
} as const
