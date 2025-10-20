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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      analytics: {
        Row: {
          alias: string | null
          created_at: string
          id: string
          last_utm_source: string | null
          last_view_at: string | null
          link_id: string
          page_views: number
          updated_at: string
          vcard_downloads: number
          whatsapp_clicks: number
        }
        Insert: {
          alias?: string | null
          created_at?: string
          id?: string
          last_utm_source?: string | null
          last_view_at?: string | null
          link_id: string
          page_views?: number
          updated_at?: string
          vcard_downloads?: number
          whatsapp_clicks?: number
        }
        Update: {
          alias?: string | null
          created_at?: string
          id?: string
          last_utm_source?: string | null
          last_view_at?: string | null
          link_id?: string
          page_views?: number
          updated_at?: string
          vcard_downloads?: number
          whatsapp_clicks?: number
        }
        Relationships: [
          {
            foreignKeyName: "analytics_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: true
            referencedRelation: "links"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          amount_invested: number
          clicks: number
          created_at: string
          fee: number
          id: string
          impressions: number
          leads: number
          plan: string
          roi_estimated: number
          user_id: string
        }
        Insert: {
          amount_invested?: number
          clicks?: number
          created_at?: string
          fee?: number
          id?: string
          impressions?: number
          leads?: number
          plan: string
          roi_estimated?: number
          user_id: string
        }
        Update: {
          amount_invested?: number
          clicks?: number
          created_at?: string
          fee?: number
          id?: string
          impressions?: number
          leads?: number
          plan?: string
          roi_estimated?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          created_at: string
          data_envio: string
          email: string
          feedback_faltando: string | null
          feedback_gostou: string | null
          feedback_melhorar: string | null
          id: string
          nome: string
          plano: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data_envio?: string
          email: string
          feedback_faltando?: string | null
          feedback_gostou?: string | null
          feedback_melhorar?: string | null
          id?: string
          nome: string
          plano?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_envio?: string
          email?: string
          feedback_faltando?: string | null
          feedback_gostou?: string | null
          feedback_melhorar?: string | null
          id?: string
          nome?: string
          plano?: string
          user_id?: string
        }
        Relationships: []
      }
      imoveis: {
        Row: {
          andar: string | null
          ativo: boolean
          bairro: string | null
          banheiros: number | null
          cidade: string | null
          corretor_id: string
          created_at: string
          descricao: string | null
          fotos: string[] | null
          id: string
          metragem: number | null
          mobilia: string | null
          preco: number
          quartos: number | null
          tipo: string
          titulo: string
          transporte_proximo: string | null
          updated_at: string
          vagas: number | null
          walk_score: number | null
        }
        Insert: {
          andar?: string | null
          ativo?: boolean
          bairro?: string | null
          banheiros?: number | null
          cidade?: string | null
          corretor_id: string
          created_at?: string
          descricao?: string | null
          fotos?: string[] | null
          id?: string
          metragem?: number | null
          mobilia?: string | null
          preco: number
          quartos?: number | null
          tipo: string
          titulo: string
          transporte_proximo?: string | null
          updated_at?: string
          vagas?: number | null
          walk_score?: number | null
        }
        Update: {
          andar?: string | null
          ativo?: boolean
          bairro?: string | null
          banheiros?: number | null
          cidade?: string | null
          corretor_id?: string
          created_at?: string
          descricao?: string | null
          fotos?: string[] | null
          id?: string
          metragem?: number | null
          mobilia?: string | null
          preco?: number
          quartos?: number | null
          tipo?: string
          titulo?: string
          transporte_proximo?: string | null
          updated_at?: string
          vagas?: number | null
          walk_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "imoveis_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          budget: number | null
          corretor_id: string
          created_at: string
          financiamento_aprovado: boolean | null
          id: string
          mensagem_inicial: string | null
          nome: string
          observacoes: string | null
          origem: string | null
          status: string
          telefone: string
          updated_at: string
          valor_entrada: number | null
        }
        Insert: {
          budget?: number | null
          corretor_id: string
          created_at?: string
          financiamento_aprovado?: boolean | null
          id?: string
          mensagem_inicial?: string | null
          nome: string
          observacoes?: string | null
          origem?: string | null
          status?: string
          telefone: string
          updated_at?: string
          valor_entrada?: number | null
        }
        Update: {
          budget?: number | null
          corretor_id?: string
          created_at?: string
          financiamento_aprovado?: boolean | null
          id?: string
          mensagem_inicial?: string | null
          nome?: string
          observacoes?: string | null
          origem?: string | null
          status?: string
          telefone?: string
          updated_at?: string
          valor_entrada?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      links: {
        Row: {
          alias: string | null
          click_count: number
          created_at: string
          email_profissional: string | null
          expires_at: string | null
          id: string
          is_primary: boolean
          message: string | null
          phone_number: string
          slug: string
          target_path: string | null
          type: Database["public"]["Enums"]["link_type"]
          user_id: string
          vcard_url: string | null
        }
        Insert: {
          alias?: string | null
          click_count?: number
          created_at?: string
          email_profissional?: string | null
          expires_at?: string | null
          id?: string
          is_primary?: boolean
          message?: string | null
          phone_number: string
          slug: string
          target_path?: string | null
          type?: Database["public"]["Enums"]["link_type"]
          user_id: string
          vcard_url?: string | null
        }
        Update: {
          alias?: string | null
          click_count?: number
          created_at?: string
          email_profissional?: string | null
          expires_at?: string | null
          id?: string
          is_primary?: boolean
          message?: string | null
          phone_number?: string
          slug?: string
          target_path?: string | null
          type?: Database["public"]["Enums"]["link_type"]
          user_id?: string
          vcard_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          areas_atuacao: string[] | null
          avatar_url: string | null
          bio_text: string | null
          cidade: string | null
          created_at: string
          creci: string | null
          email: string
          full_name: string | null
          id: string
          plan: string | null
          redes: Json | null
          segmentos: string[] | null
          subscription_expires_at: string | null
          subscription_status: string
          updated_at: string
        }
        Insert: {
          areas_atuacao?: string[] | null
          avatar_url?: string | null
          bio_text?: string | null
          cidade?: string | null
          created_at?: string
          creci?: string | null
          email: string
          full_name?: string | null
          id: string
          plan?: string | null
          redes?: Json | null
          segmentos?: string[] | null
          subscription_expires_at?: string | null
          subscription_status?: string
          updated_at?: string
        }
        Update: {
          areas_atuacao?: string[] | null
          avatar_url?: string | null
          bio_text?: string | null
          cidade?: string | null
          created_at?: string
          creci?: string | null
          email?: string
          full_name?: string | null
          id?: string
          plan?: string | null
          redes?: Json | null
          segmentos?: string[] | null
          subscription_expires_at?: string | null
          subscription_status?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_create_link: {
        Args: {
          p_type: Database["public"]["Enums"]["link_type"]
          p_user_id: string
        }
        Returns: boolean
      }
      get_link_by_slug: {
        Args: { slug_text: string }
        Returns: {
          message: string
          phone_number: string
        }[]
      }
      get_plan_limits: {
        Args: { user_plan: string }
        Returns: Json
      }
      get_public_link_and_profile: {
        Args: { alias_text?: string; slug_text: string }
        Returns: {
          areas_atuacao: string[]
          avatar_url: string
          bio_text: string
          cidade: string
          creci: string
          full_name: string
          message: string
          phone_number: string
          plan: string
          redes: Json
          segmentos: string[]
          slug: string
          target_path: string
          type: Database["public"]["Enums"]["link_type"]
          vcard_url: string
        }[]
      }
      increment_link_clicks: {
        Args: { link_slug: string }
        Returns: undefined
      }
      increment_page_views: {
        Args:
          | { link_alias?: string; link_slug: string }
          | {
              link_alias?: string
              link_slug: string
              utm_source_param?: string
            }
          | { link_slug: string }
        Returns: undefined
      }
      increment_vcard_downloads: {
        Args:
          | { link_alias?: string; link_slug: string }
          | {
              link_alias?: string
              link_slug: string
              utm_source_param?: string
            }
          | { link_slug: string }
        Returns: undefined
      }
      increment_whatsapp_clicks: {
        Args:
          | { link_alias?: string; link_slug: string }
          | {
              link_alias?: string
              link_slug: string
              utm_source_param?: string
            }
          | { link_slug: string }
        Returns: undefined
      }
      suggest_unique_slug: {
        Args: { p_base_slug: string; p_first_name: string }
        Returns: string
      }
      update_lead_status: {
        Args: { lead_id: string; new_status: string }
        Returns: undefined
      }
    }
    Enums: {
      link_type: "primary" | "alias" | "vanity"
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
      link_type: ["primary", "alias", "vanity"],
    },
  },
} as const
