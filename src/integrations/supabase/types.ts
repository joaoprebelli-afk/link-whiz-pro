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
      ai_photo_generations: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      analytics: {
        Row: {
          alias: string | null
          badge_clicks: number
          created_at: string
          id: string
          last_utm_source: string | null
          last_view_at: string | null
          link_id: string
          period_end: string | null
          period_start: string | null
          profile_id: string | null
          total_imovel_clicks: number | null
          total_leads: number | null
          total_page_views: number
          total_whatsapp_clicks: number | null
          updated_at: string
          vcard_downloads: number
          whatsapp_clicks: number
        }
        Insert: {
          alias?: string | null
          badge_clicks?: number
          created_at?: string
          id?: string
          last_utm_source?: string | null
          last_view_at?: string | null
          link_id: string
          period_end?: string | null
          period_start?: string | null
          profile_id?: string | null
          total_imovel_clicks?: number | null
          total_leads?: number | null
          total_page_views?: number
          total_whatsapp_clicks?: number | null
          updated_at?: string
          vcard_downloads?: number
          whatsapp_clicks?: number
        }
        Update: {
          alias?: string | null
          badge_clicks?: number
          created_at?: string
          id?: string
          last_utm_source?: string | null
          last_view_at?: string | null
          link_id?: string
          period_end?: string | null
          period_start?: string | null
          profile_id?: string | null
          total_imovel_clicks?: number | null
          total_leads?: number | null
          total_page_views?: number
          total_whatsapp_clicks?: number | null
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
          {
            foreignKeyName: "analytics_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          amount_invested: number
          auto_generated: boolean | null
          budget: number | null
          clicks: number
          corretor_id: string
          created_at: string
          fee: number
          id: string
          impressions: number
          leads: number
          performance_metrics: Json | null
          plan: string
          platform: string | null
          roi_estimated: number
        }
        Insert: {
          amount_invested?: number
          auto_generated?: boolean | null
          budget?: number | null
          clicks?: number
          corretor_id: string
          created_at?: string
          fee?: number
          id?: string
          impressions?: number
          leads?: number
          performance_metrics?: Json | null
          plan: string
          platform?: string | null
          roi_estimated?: number
        }
        Update: {
          amount_invested?: number
          auto_generated?: boolean | null
          budget?: number | null
          clicks?: number
          corretor_id?: string
          created_at?: string
          fee?: number
          id?: string
          impressions?: number
          leads?: number
          performance_metrics?: Json | null
          plan?: string
          platform?: string | null
          roi_estimated?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_user_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_photos: {
        Row: {
          client_name: string | null
          corretor_id: string
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          photo_url: string
          updated_at: string
        }
        Insert: {
          client_name?: string | null
          corretor_id: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          photo_url: string
          updated_at?: string
        }
        Update: {
          client_name?: string | null
          corretor_id?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          photo_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      early_adopter_config: {
        Row: {
          created_at: string
          discount_percent: number
          id: string
          is_active: boolean
          total_slots: number
          updated_at: string
          used_slots: number
        }
        Insert: {
          created_at?: string
          discount_percent?: number
          id?: string
          is_active?: boolean
          total_slots?: number
          updated_at?: string
          used_slots?: number
        }
        Update: {
          created_at?: string
          discount_percent?: number
          id?: string
          is_active?: boolean
          total_slots?: number
          updated_at?: string
          used_slots?: number
        }
        Relationships: []
      }
      featured_property_metrics: {
        Row: {
          ad_clicks: number
          ad_spend: number
          campaign_end_date: string | null
          campaign_start_date: string
          corretor_id: string
          created_at: string
          id: string
          imovel_id: string
          leads_public: number
          source: string
          updated_at: string
          views: number
          whatsapp_clicks: number
        }
        Insert: {
          ad_clicks?: number
          ad_spend?: number
          campaign_end_date?: string | null
          campaign_start_date?: string
          corretor_id: string
          created_at?: string
          id?: string
          imovel_id: string
          leads_public?: number
          source?: string
          updated_at?: string
          views?: number
          whatsapp_clicks?: number
        }
        Update: {
          ad_clicks?: number
          ad_spend?: number
          campaign_end_date?: string | null
          campaign_start_date?: string
          corretor_id?: string
          created_at?: string
          id?: string
          imovel_id?: string
          leads_public?: number
          source?: string
          updated_at?: string
          views?: number
          whatsapp_clicks?: number
        }
        Relationships: [
          {
            foreignKeyName: "featured_property_metrics_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "featured_property_metrics_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          approved: boolean | null
          comment: string | null
          corretor_id: string
          created_at: string
          data_envio: string
          email: string
          faltando: string | null
          id: string
          melhorar: string | null
          nome: string
          plano: string
          prosseguir: string | null
          rating: number | null
          reviewer_name: string | null
          reviewer_photo: string | null
        }
        Insert: {
          approved?: boolean | null
          comment?: string | null
          corretor_id: string
          created_at?: string
          data_envio?: string
          email: string
          faltando?: string | null
          id?: string
          melhorar?: string | null
          nome: string
          plano?: string
          prosseguir?: string | null
          rating?: number | null
          reviewer_name?: string | null
          reviewer_photo?: string | null
        }
        Update: {
          approved?: boolean | null
          comment?: string | null
          corretor_id?: string
          created_at?: string
          data_envio?: string
          email?: string
          faltando?: string | null
          id?: string
          melhorar?: string | null
          nome?: string
          plano?: string
          prosseguir?: string | null
          rating?: number | null
          reviewer_name?: string | null
          reviewer_photo?: string | null
        }
        Relationships: []
      }
      imobizap_care_contributions: {
        Row: {
          amount: number
          corretor_id: string
          created_at: string
          id: string
          payment_reference: string
        }
        Insert: {
          amount: number
          corretor_id: string
          created_at?: string
          id?: string
          payment_reference: string
        }
        Update: {
          amount?: number
          corretor_id?: string
          created_at?: string
          id?: string
          payment_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "imobizap_care_contributions_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      imoveis: {
        Row: {
          andar: string | null
          archived_at: string | null
          ativo: boolean
          bairro: string | null
          banheiros: number | null
          caracteristicas_extras: string[] | null
          cep: string | null
          cidade: string | null
          condicao_geral: string | null
          condominio: number | null
          corretor_id: string
          created_at: string
          descricao: string | null
          endereco_completo: string | null
          entrega_prevista: string | null
          estado: string | null
          featured_order: number | null
          featured_since: string | null
          featured_until: string | null
          foto_capa: string | null
          fotos: string[] | null
          id: string
          iptu: number | null
          is_featured: boolean | null
          latitude: number | null
          leads_count: number | null
          longitude: number | null
          metragem: number | null
          mobilia: string | null
          place_id: string | null
          preco: number
          quartos: number | null
          slug: string | null
          status: Database["public"]["Enums"]["imovel_status"] | null
          status_construcao: string | null
          tags: Json | null
          tipo: string
          titulo: string
          transporte_proximo: string | null
          updated_at: string
          vagas: number | null
          views_count: number | null
          vista: string | null
          walk_score: number | null
          whatsapp_clicks_count: number | null
        }
        Insert: {
          andar?: string | null
          archived_at?: string | null
          ativo?: boolean
          bairro?: string | null
          banheiros?: number | null
          caracteristicas_extras?: string[] | null
          cep?: string | null
          cidade?: string | null
          condicao_geral?: string | null
          condominio?: number | null
          corretor_id: string
          created_at?: string
          descricao?: string | null
          endereco_completo?: string | null
          entrega_prevista?: string | null
          estado?: string | null
          featured_order?: number | null
          featured_since?: string | null
          featured_until?: string | null
          foto_capa?: string | null
          fotos?: string[] | null
          id?: string
          iptu?: number | null
          is_featured?: boolean | null
          latitude?: number | null
          leads_count?: number | null
          longitude?: number | null
          metragem?: number | null
          mobilia?: string | null
          place_id?: string | null
          preco: number
          quartos?: number | null
          slug?: string | null
          status?: Database["public"]["Enums"]["imovel_status"] | null
          status_construcao?: string | null
          tags?: Json | null
          tipo: string
          titulo: string
          transporte_proximo?: string | null
          updated_at?: string
          vagas?: number | null
          views_count?: number | null
          vista?: string | null
          walk_score?: number | null
          whatsapp_clicks_count?: number | null
        }
        Update: {
          andar?: string | null
          archived_at?: string | null
          ativo?: boolean
          bairro?: string | null
          banheiros?: number | null
          caracteristicas_extras?: string[] | null
          cep?: string | null
          cidade?: string | null
          condicao_geral?: string | null
          condominio?: number | null
          corretor_id?: string
          created_at?: string
          descricao?: string | null
          endereco_completo?: string | null
          entrega_prevista?: string | null
          estado?: string | null
          featured_order?: number | null
          featured_since?: string | null
          featured_until?: string | null
          foto_capa?: string | null
          fotos?: string[] | null
          id?: string
          iptu?: number | null
          is_featured?: boolean | null
          latitude?: number | null
          leads_count?: number | null
          longitude?: number | null
          metragem?: number | null
          mobilia?: string | null
          place_id?: string | null
          preco?: number
          quartos?: number | null
          slug?: string | null
          status?: Database["public"]["Enums"]["imovel_status"] | null
          status_construcao?: string | null
          tags?: Json | null
          tipo?: string
          titulo?: string
          transporte_proximo?: string | null
          updated_at?: string
          vagas?: number | null
          views_count?: number | null
          vista?: string | null
          walk_score?: number | null
          whatsapp_clicks_count?: number | null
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
          auto_action: string | null
          bairro: string | null
          budget: number | null
          cidade: string | null
          corretor_id: string
          created_at: string
          financiamento_aprovado: boolean | null
          follow_up_notes: string | null
          id: string
          imovel_id: string | null
          interest: string | null
          last_contact_at: string | null
          last_contacted_at: string | null
          mensagem_inicial: string | null
          next_follow_up: string | null
          nome: string
          observacoes: string | null
          origem: string | null
          origin_logo: string | null
          priority: Database["public"]["Enums"]["lead_priority"] | null
          prospect_date: string | null
          status: string
          telefone: string
          tipo_imovel: string | null
          updated_at: string
          valor_entrada: number | null
        }
        Insert: {
          auto_action?: string | null
          bairro?: string | null
          budget?: number | null
          cidade?: string | null
          corretor_id: string
          created_at?: string
          financiamento_aprovado?: boolean | null
          follow_up_notes?: string | null
          id?: string
          imovel_id?: string | null
          interest?: string | null
          last_contact_at?: string | null
          last_contacted_at?: string | null
          mensagem_inicial?: string | null
          next_follow_up?: string | null
          nome: string
          observacoes?: string | null
          origem?: string | null
          origin_logo?: string | null
          priority?: Database["public"]["Enums"]["lead_priority"] | null
          prospect_date?: string | null
          status?: string
          telefone: string
          tipo_imovel?: string | null
          updated_at?: string
          valor_entrada?: number | null
        }
        Update: {
          auto_action?: string | null
          bairro?: string | null
          budget?: number | null
          cidade?: string | null
          corretor_id?: string
          created_at?: string
          financiamento_aprovado?: boolean | null
          follow_up_notes?: string | null
          id?: string
          imovel_id?: string | null
          interest?: string | null
          last_contact_at?: string | null
          last_contacted_at?: string | null
          mensagem_inicial?: string | null
          next_follow_up?: string | null
          nome?: string
          observacoes?: string | null
          origem?: string | null
          origin_logo?: string | null
          priority?: Database["public"]["Enums"]["lead_priority"] | null
          prospect_date?: string | null
          status?: string
          telefone?: string
          tipo_imovel?: string | null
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
          {
            foreignKeyName: "leads_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
        ]
      }
      links: {
        Row: {
          alias: string | null
          click_count: number
          corretor_id: string
          created_at: string
          email_profissional: string | null
          expires_at: string | null
          id: string
          is_primary: boolean
          is_verified: boolean | null
          message: string | null
          share_count: number | null
          slug: string
          target_path: string | null
          type: Database["public"]["Enums"]["link_type"]
          vcard_url: string | null
          whatsapp_number: string
        }
        Insert: {
          alias?: string | null
          click_count?: number
          corretor_id: string
          created_at?: string
          email_profissional?: string | null
          expires_at?: string | null
          id?: string
          is_primary?: boolean
          is_verified?: boolean | null
          message?: string | null
          share_count?: number | null
          slug: string
          target_path?: string | null
          type?: Database["public"]["Enums"]["link_type"]
          vcard_url?: string | null
          whatsapp_number: string
        }
        Update: {
          alias?: string | null
          click_count?: number
          corretor_id?: string
          created_at?: string
          email_profissional?: string | null
          expires_at?: string | null
          id?: string
          is_primary?: boolean
          is_verified?: boolean | null
          message?: string | null
          share_count?: number | null
          slug?: string
          target_path?: string | null
          type?: Database["public"]["Enums"]["link_type"]
          vcard_url?: string | null
          whatsapp_number?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          areas_atuacao: string[] | null
          avatar_url: string | null
          badge_type: Database["public"]["Enums"]["badge_type"] | null
          badges: Json | null
          banner_photo: string | null
          bio_text: string | null
          cidade: string | null
          contact_button_text: string | null
          created_at: string
          creci: string | null
          email: string
          full_name: string | null
          gender: string | null
          headline: string | null
          id: string
          is_early_adopter: boolean | null
          payment_method: string | null
          plan: string | null
          profile_completion_dismissed_at: string | null
          profile_photo: string | null
          profissao: string | null
          redes: Json | null
          redirect_url: string | null
          response_time: string | null
          segmentos: string[] | null
          show_reviews: boolean | null
          subscription_expires_at: string | null
          subscription_plan: string | null
          subscription_price: number | null
          subscription_started_at: string | null
          subscription_status: string
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string
          verified: boolean | null
          video_url: string | null
          whatsapp_message: string | null
          whatsapp_number: string | null
        }
        Insert: {
          areas_atuacao?: string[] | null
          avatar_url?: string | null
          badge_type?: Database["public"]["Enums"]["badge_type"] | null
          badges?: Json | null
          banner_photo?: string | null
          bio_text?: string | null
          cidade?: string | null
          contact_button_text?: string | null
          created_at?: string
          creci?: string | null
          email: string
          full_name?: string | null
          gender?: string | null
          headline?: string | null
          id: string
          is_early_adopter?: boolean | null
          payment_method?: string | null
          plan?: string | null
          profile_completion_dismissed_at?: string | null
          profile_photo?: string | null
          profissao?: string | null
          redes?: Json | null
          redirect_url?: string | null
          response_time?: string | null
          segmentos?: string[] | null
          show_reviews?: boolean | null
          subscription_expires_at?: string | null
          subscription_plan?: string | null
          subscription_price?: number | null
          subscription_started_at?: string | null
          subscription_status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          verified?: boolean | null
          video_url?: string | null
          whatsapp_message?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          areas_atuacao?: string[] | null
          avatar_url?: string | null
          badge_type?: Database["public"]["Enums"]["badge_type"] | null
          badges?: Json | null
          banner_photo?: string | null
          bio_text?: string | null
          cidade?: string | null
          contact_button_text?: string | null
          created_at?: string
          creci?: string | null
          email?: string
          full_name?: string | null
          gender?: string | null
          headline?: string | null
          id?: string
          is_early_adopter?: boolean | null
          payment_method?: string | null
          plan?: string | null
          profile_completion_dismissed_at?: string | null
          profile_photo?: string | null
          profissao?: string | null
          redes?: Json | null
          redirect_url?: string | null
          response_time?: string | null
          segmentos?: string[] | null
          show_reviews?: boolean | null
          subscription_expires_at?: string | null
          subscription_plan?: string | null
          subscription_price?: number | null
          subscription_started_at?: string | null
          subscription_status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          verified?: boolean | null
          video_url?: string | null
          whatsapp_message?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          corretor_id: string
          created_at: string
          id: string
          token: string
          updated_at: string
        }
        Insert: {
          corretor_id: string
          created_at?: string
          id?: string
          token: string
          updated_at?: string
        }
        Update: {
          corretor_id?: string
          created_at?: string
          id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_links: {
        Row: {
          auto_deleted_at: string | null
          corretor_id: string
          created_at: string
          expires_at: string
          id: string
          max_uses: number
          token: string
          used: boolean
          uses_count: number
        }
        Insert: {
          auto_deleted_at?: string | null
          corretor_id: string
          created_at?: string
          expires_at?: string
          id?: string
          max_uses?: number
          token?: string
          used?: boolean
          uses_count?: number
        }
        Update: {
          auto_deleted_at?: string | null
          corretor_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          max_uses?: number
          token?: string
          used?: boolean
          uses_count?: number
        }
        Relationships: []
      }
      reviews: {
        Row: {
          anonymous: boolean
          approved: boolean
          comment: string
          corretor_id: string
          corretor_response: string | null
          created_at: string
          id: string
          photo_url: string | null
          rating: number
          review_link_id: string | null
          reviewer_email: string | null
          reviewer_name: string
          reviewer_phone: string | null
          submitted_at: string
        }
        Insert: {
          anonymous?: boolean
          approved?: boolean
          comment: string
          corretor_id: string
          corretor_response?: string | null
          created_at?: string
          id?: string
          photo_url?: string | null
          rating: number
          review_link_id?: string | null
          reviewer_email?: string | null
          reviewer_name: string
          reviewer_phone?: string | null
          submitted_at?: string
        }
        Update: {
          anonymous?: boolean
          approved?: boolean
          comment?: string
          corretor_id?: string
          corretor_response?: string | null
          created_at?: string
          id?: string
          photo_url?: string | null
          rating?: number
          review_link_id?: string | null
          reviewer_email?: string | null
          reviewer_name?: string
          reviewer_phone?: string | null
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_review_link_id_fkey"
            columns: ["review_link_id"]
            isOneToOne: false
            referencedRelation: "review_links"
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
      public_reviews: {
        Row: {
          anonymous: boolean | null
          approved: boolean | null
          comment: string | null
          corretor_id: string | null
          corretor_response: string | null
          created_at: string | null
          id: string | null
          photo_url: string | null
          rating: number | null
          reviewer_name: string | null
          submitted_at: string | null
        }
        Insert: {
          anonymous?: boolean | null
          approved?: boolean | null
          comment?: string | null
          corretor_id?: string | null
          corretor_response?: string | null
          created_at?: string | null
          id?: string | null
          photo_url?: string | null
          rating?: number | null
          reviewer_name?: never
          submitted_at?: string | null
        }
        Update: {
          anonymous?: boolean | null
          approved?: boolean | null
          comment?: string | null
          corretor_id?: string | null
          corretor_response?: string | null
          created_at?: string | null
          id?: string | null
          photo_url?: string | null
          rating?: number | null
          reviewer_name?: never
          submitted_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      auto_delete_expired_review_links: { Args: never; Returns: undefined }
      can_create_link: {
        Args: {
          p_type: Database["public"]["Enums"]["link_type"]
          p_user_id: string
        }
        Returns: boolean
      }
      check_review_link_rate_limit: {
        Args: { p_corretor_id: string }
        Returns: boolean
      }
      generate_imovel_slug: {
        Args: { p_id: string; p_titulo: string }
        Returns: string
      }
      get_early_adopter_slots: { Args: never; Returns: Json }
      get_link_by_slug: {
        Args: { slug_text: string }
        Returns: {
          message: string
          phone_number: string
        }[]
      }
      get_plan_limits: { Args: { user_plan: string }; Returns: Json }
      get_public_link_and_profile: {
        Args: { alias_text?: string; slug_text: string }
        Returns: {
          areas_atuacao: string[]
          avatar_url: string
          badge_type: string
          badges: Json
          banner_photo: string
          bio_text: string
          cidade: string
          creci: string
          full_name: string
          gender: string
          headline: string
          message: string
          phone_number: string
          plan: string
          profile_id: string
          profile_photo: string
          redes: Json
          response_time: string
          segmentos: string[]
          slug: string
          target_path: string
          type: Database["public"]["Enums"]["link_type"]
          vcard_url: string
          verified: boolean
          video_url: string
          whatsapp_number: string
        }[]
      }
      get_user_id_by_slug: {
        Args: { alias_text?: string; slug_text: string }
        Returns: string
      }
      get_user_roles: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_badge_clicks: {
        Args: {
          link_alias?: string
          link_slug: string
          utm_source_param?: string
        }
        Returns: undefined
      }
      increment_featured_property_metrics: {
        Args: { p_imovel_id: string; p_metric_type: string; p_source?: string }
        Returns: undefined
      }
      increment_imovel_leads: {
        Args: { p_imovel_id: string }
        Returns: undefined
      }
      increment_imovel_views: {
        Args: { p_imovel_id: string }
        Returns: undefined
      }
      increment_imovel_whatsapp: {
        Args: { p_imovel_id: string }
        Returns: undefined
      }
      increment_link_clicks: { Args: { link_slug: string }; Returns: undefined }
      increment_page_views:
        | { Args: { link_slug: string }; Returns: undefined }
        | {
            Args: { link_alias?: string; link_slug: string }
            Returns: undefined
          }
        | {
            Args: {
              link_alias?: string
              link_slug: string
              utm_source_param?: string
            }
            Returns: undefined
          }
      increment_vcard_downloads:
        | { Args: { link_slug: string }; Returns: undefined }
        | {
            Args: { link_alias?: string; link_slug: string }
            Returns: undefined
          }
        | {
            Args: {
              link_alias?: string
              link_slug: string
              utm_source_param?: string
            }
            Returns: undefined
          }
      increment_whatsapp_clicks:
        | { Args: { link_slug: string }; Returns: undefined }
        | {
            Args: { link_alias?: string; link_slug: string }
            Returns: undefined
          }
        | {
            Args: {
              link_alias?: string
              link_slug: string
              utm_source_param?: string
            }
            Returns: undefined
          }
      set_featured_imovel: {
        Args: { p_imovel_id?: string }
        Returns: {
          changed: boolean
          current_featured_id: string
          featured_since: string
          locked: boolean
          message: string
          next_change_at: string
        }[]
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
      app_role: "admin" | "moderator" | "user"
      badge_type: "destaque" | "verificado" | "vip"
      imovel_status: "disponivel" | "vendido" | "em_negociacao"
      lead_priority: "baixa" | "media" | "alta"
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
      app_role: ["admin", "moderator", "user"],
      badge_type: ["destaque", "verificado", "vip"],
      imovel_status: ["disponivel", "vendido", "em_negociacao"],
      lead_priority: ["baixa", "media", "alta"],
      link_type: ["primary", "alias", "vanity"],
    },
  },
} as const
