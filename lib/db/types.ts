
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "customers": {
                  Row: {
                    "address_line": string | null,"city": string | null,"created_at": string,"dealer_id": string,"deleted_at": string | null,"email": string | null,"first_name": string,"id": string,"last_name": string,"licence_expiry": string | null,"licence_number": string | null,"licence_photo_path": string | null,"middle_name": string | null,"phone": string | null,"postal_code": string | null,"province": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line"?: string | null,"city"?: string | null,"created_at"?: string,"dealer_id": string,"deleted_at"?: string | null,"email"?: string | null,"first_name": string,"id"?: string,"last_name": string,"licence_expiry"?: string | null,"licence_number"?: string | null,"licence_photo_path"?: string | null,"middle_name"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"province"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string | null,"city"?: string | null,"created_at"?: string,"dealer_id"?: string,"deleted_at"?: string | null,"email"?: string | null,"first_name"?: string,"id"?: string,"last_name"?: string,"licence_expiry"?: string | null,"licence_number"?: string | null,"licence_photo_path"?: string | null,"middle_name"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"province"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"dealer_domains": {
                  Row: {
                    "created_at": string,"dealer_id": string,"hostname": string,"id": string,"is_primary": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dealer_id": string,"hostname": string,"id"?: string,"is_primary"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"dealer_id"?: string,"hostname"?: string,"id"?: string,"is_primary"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_domains_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"dealer_invites": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"dealer_id": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"dealer_id": string,"email": string,"expires_at": string,"id"?: string,"invited_by"?: string | null,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"dealer_id"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_invites_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"dealer_private": {
                  Row: {
                    "dealer_id": string,"google_account": string | null,"google_connected_by": string | null,"google_location": string | null,"google_location_title": string | null,"google_rating": number | null,"google_refresh_token": string | null,"google_review_count": number | null,"google_sync_error": string | null,"google_synced_at": string | null,"internal_notes": string | null,"lead_emails": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dealer_id": string,"google_account"?: string | null,"google_connected_by"?: string | null,"google_location"?: string | null,"google_location_title"?: string | null,"google_rating"?: number | null,"google_refresh_token"?: string | null,"google_review_count"?: number | null,"google_sync_error"?: string | null,"google_synced_at"?: string | null,"internal_notes"?: string | null,"lead_emails"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "dealer_id"?: string,"google_account"?: string | null,"google_connected_by"?: string | null,"google_location"?: string | null,"google_location_title"?: string | null,"google_rating"?: number | null,"google_refresh_token"?: string | null,"google_review_count"?: number | null,"google_sync_error"?: string | null,"google_synced_at"?: string | null,"internal_notes"?: string | null,"lead_emails"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_private_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: true
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"dealer_users": {
                  Row: {
                    "created_at": string,"dealer_id": string,"full_name": string | null,"registration_number": string | null,"role": Database["public"]['Enums']["dealer_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dealer_id": string,"full_name"?: string | null,"registration_number"?: string | null,"role"?: Database["public"]['Enums']["dealer_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"dealer_id"?: string,"full_name"?: string | null,"registration_number"?: string | null,"role"?: Database["public"]['Enums']["dealer_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dealer_users_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"dealers": {
                  Row: {
                    "about_blurb": string | null,"address_line": string | null,"city": string | null,"contract_text": Json | null,"country": string,"created_at": string,"dealer_registration_number": string | null,"default_interest_rate_bps": number,"default_term_months": number,"email": string | null,"favicon_path": string | null,"fax": string | null,"features": NonNullable<Json>,"financing_url": string | null,"google_maps_url": string | null,"hero_headline": string | null,"hero_image_path": string | null,"hero_subheadline": string | null,"hero_video_url": string | null,"home_sections": NonNullable<Json>,"hours": NonNullable<Json>,"id": string,"is_active": boolean,"legal_name": string | null,"logo_path": string | null,"map_embed_url": string | null,"name": string,"phone": string | null,"postal_code": string | null,"price_disclaimer": string,"province": string | null,"registration_note": string | null,"slug": string,"socials": NonNullable<Json>,"tax_id": string | null,"tax_rate_bps": number,"theme": NonNullable<Json>,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about_blurb"?: string | null,"address_line"?: string | null,"city"?: string | null,"contract_text"?: Json | null,"country"?: string,"created_at"?: string,"dealer_registration_number"?: string | null,"default_interest_rate_bps"?: number,"default_term_months"?: number,"email"?: string | null,"favicon_path"?: string | null,"fax"?: string | null,"features"?: NonNullable<Json>,"financing_url"?: string | null,"google_maps_url"?: string | null,"hero_headline"?: string | null,"hero_image_path"?: string | null,"hero_subheadline"?: string | null,"hero_video_url"?: string | null,"home_sections"?: NonNullable<Json>,"hours"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"legal_name"?: string | null,"logo_path"?: string | null,"map_embed_url"?: string | null,"name": string,"phone"?: string | null,"postal_code"?: string | null,"price_disclaimer"?: string,"province"?: string | null,"registration_note"?: string | null,"slug": string,"socials"?: NonNullable<Json>,"tax_id"?: string | null,"tax_rate_bps"?: number,"theme"?: NonNullable<Json>,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "about_blurb"?: string | null,"address_line"?: string | null,"city"?: string | null,"contract_text"?: Json | null,"country"?: string,"created_at"?: string,"dealer_registration_number"?: string | null,"default_interest_rate_bps"?: number,"default_term_months"?: number,"email"?: string | null,"favicon_path"?: string | null,"fax"?: string | null,"features"?: NonNullable<Json>,"financing_url"?: string | null,"google_maps_url"?: string | null,"hero_headline"?: string | null,"hero_image_path"?: string | null,"hero_subheadline"?: string | null,"hero_video_url"?: string | null,"home_sections"?: NonNullable<Json>,"hours"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"legal_name"?: string | null,"logo_path"?: string | null,"map_embed_url"?: string | null,"name"?: string,"phone"?: string | null,"postal_code"?: string | null,"price_disclaimer"?: string,"province"?: string | null,"registration_note"?: string | null,"slug"?: string,"socials"?: NonNullable<Json>,"tax_id"?: string | null,"tax_rate_bps"?: number,"theme"?: NonNullable<Json>,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"leads": {
                  Row: {
                    "consent": boolean,"created_at": string,"dealer_id": string,"details": NonNullable<Json>,"email": string | null,"id": string,"ip_hash": string | null,"message": string | null,"name": string,"phone": string | null,"source_url": string | null,"status": Database["public"]['Enums']["lead_status"],"type": Database["public"]['Enums']["lead_type"],"updated_at": string,"vehicle_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consent"?: boolean,"created_at"?: string,"dealer_id": string,"details"?: NonNullable<Json>,"email"?: string | null,"id"?: string,"ip_hash"?: string | null,"message"?: string | null,"name": string,"phone"?: string | null,"source_url"?: string | null,"status"?: Database["public"]['Enums']["lead_status"],"type": Database["public"]['Enums']["lead_type"],"updated_at"?: string,"vehicle_id"?: string | null
                  }
                  Update: {
                    "consent"?: boolean,"created_at"?: string,"dealer_id"?: string,"details"?: NonNullable<Json>,"email"?: string | null,"id"?: string,"ip_hash"?: string | null,"message"?: string | null,"name"?: string,"phone"?: string | null,"source_url"?: string | null,"status"?: Database["public"]['Enums']["lead_status"],"type"?: Database["public"]['Enums']["lead_type"],"updated_at"?: string,"vehicle_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_vehicle_id_fkey"
      columns: ["vehicle_id"]
isOneToOne: false
      referencedRelation: "vehicles"
      referencedColumns: ["id"]
    }
                  ]
                },"pages": {
                  Row: {
                    "content_md": string,"dealer_id": string,"id": string,"key": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content_md"?: string,"dealer_id": string,"id"?: string,"key": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "content_md"?: string,"dealer_id"?: string,"id"?: string,"key"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pages_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviews": {
                  Row: {
                    "author": string,"author_photo_url": string | null,"body": string,"created_at": string,"dealer_id": string,"external_id": string | null,"featured_order": number | null,"id": string,"is_published": boolean,"last_synced_at": string | null,"rating": number | null,"removed_at": string | null,"reply_text": string | null,"review_date": string | null,"sort_order": number,"source": string,"source_label": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author": string,"author_photo_url"?: string | null,"body": string,"created_at"?: string,"dealer_id": string,"external_id"?: string | null,"featured_order"?: number | null,"id"?: string,"is_published"?: boolean,"last_synced_at"?: string | null,"rating"?: number | null,"removed_at"?: string | null,"reply_text"?: string | null,"review_date"?: string | null,"sort_order"?: number,"source"?: string,"source_label"?: string | null
                  }
                  Update: {
                    "author"?: string,"author_photo_url"?: string | null,"body"?: string,"created_at"?: string,"dealer_id"?: string,"external_id"?: string | null,"featured_order"?: number | null,"id"?: string,"is_published"?: boolean,"last_synced_at"?: string | null,"rating"?: number | null,"removed_at"?: string | null,"reply_text"?: string | null,"review_date"?: string | null,"sort_order"?: number,"source"?: string,"source_label"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"sales": {
                  Row: {
                    "co_customer_id": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"deal_type": string,"dealer_id": string,"details": NonNullable<Json>,"finalized_at": string | null,"finalized_by": string | null,"id": string,"notes": string,"sale_date": string,"snapshot": Json | null,"status": Database["public"]['Enums']["sale_status"],"updated_at": string,"vehicle_id": string | null,"wholesale": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "co_customer_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"deal_type"?: string,"dealer_id": string,"details"?: NonNullable<Json>,"finalized_at"?: string | null,"finalized_by"?: string | null,"id"?: string,"notes"?: string,"sale_date": string,"snapshot"?: Json | null,"status"?: Database["public"]['Enums']["sale_status"],"updated_at"?: string,"vehicle_id"?: string | null,"wholesale"?: boolean
                  }
                  Update: {
                    "co_customer_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"deal_type"?: string,"dealer_id"?: string,"details"?: NonNullable<Json>,"finalized_at"?: string | null,"finalized_by"?: string | null,"id"?: string,"notes"?: string,"sale_date"?: string,"snapshot"?: Json | null,"status"?: Database["public"]['Enums']["sale_status"],"updated_at"?: string,"vehicle_id"?: string | null,"wholesale"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "sales_co_customer_id_dealer_id_fkey"
      columns: ["co_customer_id","dealer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","dealer_id"]
    },{
      foreignKeyName: "sales_customer_id_dealer_id_fkey"
      columns: ["customer_id","dealer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","dealer_id"]
    },{
      foreignKeyName: "sales_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_vehicle_id_dealer_id_fkey"
      columns: ["vehicle_id","dealer_id"]
isOneToOne: false
      referencedRelation: "vehicles"
      referencedColumns: ["id","dealer_id"]
    }
                  ]
                },"team_members": {
                  Row: {
                    "created_at": string,"dealer_id": string,"email": string | null,"id": string,"is_published": boolean,"name": string,"phone": string | null,"photo_path": string | null,"sort_order": number,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dealer_id": string,"email"?: string | null,"id"?: string,"is_published"?: boolean,"name": string,"phone"?: string | null,"photo_path"?: string | null,"sort_order"?: number,"title"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"dealer_id"?: string,"email"?: string | null,"id"?: string,"is_published"?: boolean,"name"?: string,"phone"?: string | null,"photo_path"?: string | null,"sort_order"?: number,"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_members_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                },"vehicle_photos": {
                  Row: {
                    "alt": string | null,"bytes": number,"created_at": string,"dealer_id": string,"height": number,"id": string,"path_full": string,"path_thumb": string,"sort_order": number,"vehicle_id": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string | null,"bytes"?: number,"created_at"?: string,"dealer_id": string,"height": number,"id"?: string,"path_full": string,"path_thumb": string,"sort_order"?: number,"vehicle_id": string,"width": number
                  }
                  Update: {
                    "alt"?: string | null,"bytes"?: number,"created_at"?: string,"dealer_id"?: string,"height"?: number,"id"?: string,"path_full"?: string,"path_thumb"?: string,"sort_order"?: number,"vehicle_id"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "vehicle_photos_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vehicle_photos_vehicle_id_dealer_id_fkey"
      columns: ["vehicle_id","dealer_id"]
isOneToOne: false
      referencedRelation: "vehicles"
      referencedColumns: ["id","dealer_id"]
    }
                  ]
                },"vehicle_views": {
                  Row: {
                    "day": string,"dealer_id": string,"vehicle_id": string,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day"?: string,"dealer_id": string,"vehicle_id": string,"views"?: number
                  }
                  Update: {
                    "day"?: string,"dealer_id"?: string,"vehicle_id"?: string,"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "vehicle_views_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vehicle_views_vehicle_id_fkey"
      columns: ["vehicle_id"]
isOneToOne: false
      referencedRelation: "vehicles"
      referencedColumns: ["id"]
    }
                  ]
                },"vehicles": {
                  Row: {
                    "body_type": string | null,"call_for_price": boolean,"condition": string,"created_at": string,"created_by": string | null,"cylinders": number | null,"dealer_id": string,"description": string | null,"disclosure_details": NonNullable<Json>,"disclosures": string | null,"doors": number | null,"drivetrain": string | null,"effective_price_cents": number | null,"engine": string | null,"exterior_color": string | null,"exterior_color_name": string | null,"features": (string)[],"fuel_city_l100km": number | null,"fuel_hwy_l100km": number | null,"fuel_type": string | null,"history_report_url": string | null,"id": string,"in_stock_on": string,"interior_color": string | null,"interior_color_name": string | null,"is_featured": boolean,"make": string,"model": string,"odometer_km": number | null,"price_cents": number | null,"published_at": string | null,"repair_report_url": string | null,"seats": number | null,"show_vin": boolean,"slug": string,"sold_at": string | null,"special_price_cents": number | null,"status": Database["public"]['Enums']["vehicle_status"],"stock_number": string,"tags": (string)[],"transmission": string | null,"trim": string | null,"updated_at": string,"video_url": string | null,"vin": string | null,"window_sticker_url": string | null,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body_type"?: string | null,"call_for_price"?: boolean,"condition"?: string,"created_at"?: string,"created_by"?: string | null,"cylinders"?: number | null,"dealer_id": string,"description"?: string | null,"disclosure_details"?: NonNullable<Json>,"disclosures"?: string | null,"doors"?: number | null,"drivetrain"?: string | null,"effective_price_cents"?: never,"engine"?: string | null,"exterior_color"?: string | null,"exterior_color_name"?: string | null,"features"?: (string)[],"fuel_city_l100km"?: number | null,"fuel_hwy_l100km"?: number | null,"fuel_type"?: string | null,"history_report_url"?: string | null,"id"?: string,"in_stock_on"?: string,"interior_color"?: string | null,"interior_color_name"?: string | null,"is_featured"?: boolean,"make": string,"model": string,"odometer_km"?: number | null,"price_cents"?: number | null,"published_at"?: string | null,"repair_report_url"?: string | null,"seats"?: number | null,"show_vin"?: boolean,"slug": string,"sold_at"?: string | null,"special_price_cents"?: number | null,"status"?: Database["public"]['Enums']["vehicle_status"],"stock_number": string,"tags"?: (string)[],"transmission"?: string | null,"trim"?: string | null,"updated_at"?: string,"video_url"?: string | null,"vin"?: string | null,"window_sticker_url"?: string | null,"year": number
                  }
                  Update: {
                    "body_type"?: string | null,"call_for_price"?: boolean,"condition"?: string,"created_at"?: string,"created_by"?: string | null,"cylinders"?: number | null,"dealer_id"?: string,"description"?: string | null,"disclosure_details"?: NonNullable<Json>,"disclosures"?: string | null,"doors"?: number | null,"drivetrain"?: string | null,"effective_price_cents"?: never,"engine"?: string | null,"exterior_color"?: string | null,"exterior_color_name"?: string | null,"features"?: (string)[],"fuel_city_l100km"?: number | null,"fuel_hwy_l100km"?: number | null,"fuel_type"?: string | null,"history_report_url"?: string | null,"id"?: string,"in_stock_on"?: string,"interior_color"?: string | null,"interior_color_name"?: string | null,"is_featured"?: boolean,"make"?: string,"model"?: string,"odometer_km"?: number | null,"price_cents"?: number | null,"published_at"?: string | null,"repair_report_url"?: string | null,"seats"?: number | null,"show_vin"?: boolean,"slug"?: string,"sold_at"?: string | null,"special_price_cents"?: number | null,"status"?: Database["public"]['Enums']["vehicle_status"],"stock_number"?: string,"tags"?: (string)[],"transmission"?: string | null,"trim"?: string | null,"updated_at"?: string,"video_url"?: string | null,"vin"?: string | null,"window_sticker_url"?: string | null,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "vehicles_dealer_id_fkey"
      columns: ["dealer_id"]
isOneToOne: false
      referencedRelation: "dealers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "clear_google_connection":
{ Args: { "target_dealer": string }; Returns: string
                           },
"dealer_team":
{ Args: { "target_dealer": string }; Returns: {
              "email": string,"full_name": string,"joined_at": string,"registration_number": string,"role": Database["public"]['Enums']["dealer_role"],"user_id": string
            }[]
                           },
"increment_vehicle_view":
{ Args: { "p_vehicle_id": string }; Returns: undefined
                           },
"invite_lookup":
{ Args: { "secret_hash": string }; Returns: {
              "dealer_id": string,"email": string
            }[]
                           },
"set_google_connection":
{ Args: { "account": string,"location": string,"location_title": string,"maps_url": string,"target_dealer": string,"token_cipher": string }; Returns: undefined
                           }
          }
          Enums: {
            "dealer_role": "owner"|"staff","lead_status": "new"|"contacted"|"closed","lead_type": "contact"|"vehicle_inquiry"|"test_drive"|"trade_in","sale_status": "draft"|"final"|"cancelled","vehicle_status": "draft"|"coming_soon"|"available"|"sold"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "dealer_role": ["owner", "staff"],"lead_status": ["new", "contacted", "closed"],"lead_type": ["contact", "vehicle_inquiry", "test_drive", "trade_in"],"sale_status": ["draft", "final", "cancelled"],"vehicle_status": ["draft", "coming_soon", "available", "sold"]
          }
        }
} as const
