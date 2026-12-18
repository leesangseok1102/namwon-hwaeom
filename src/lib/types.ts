export type PensionStatus = "draft" | "published" | "archived";
export type StayType = "experience" | "pension" | "camping" | "guesthouse";
export type PensionStage = "open" | "preparing" | "demo";
export type UnitType = "room" | "house" | "site" | "deck" | "glamping";
export type UnitStatus = "active" | "hidden";

export type Unit = {
  id: string;
  pension_id: string;
  name: string;
  unit_type: UnitType;
  capacity: string | null;
  base_price: number | null;
  weekend_price: number | null;
  description: string | null;
  includes: string[] | null;
  status: UnitStatus;
  sort_order: number;
  airbnb_ical_url?: string | null;
  other_ical_url?: string | null;
  naver_booking_url?: string | null;
  ical_synced_at?: string | null;
  ical_sync_result?: string | null;
  created_at: string;
  updated_at: string;
};

export type ExternalSource = "airbnb" | "other" | "naver" | "block";
export type ExternalStatus = "active" | "cancelled";

export type ExternalBlock = {
  id: string;
  pension_id: string;
  unit_id: string;
  source: ExternalSource;
  external_uid: string;
  summary: string | null;
  guest_name: string | null;
  phone: string | null;
  check_in: string;
  check_out: string;
  guests: number | null;
  amount: number | null;
  memo: string | null;
  status: ExternalStatus;
  created_at: string;
  updated_at: string;
};

export type RoomInfo = {
  name: string;
  capacity?: string;
  note?: string;
};

export type Pension = {
  id: string;
  slug: string;
  name: string;
  region: string | null;
  address: string | null;
  summary: string | null;
  description: string | null;
  amenities: string[] | null;
  rooms: RoomInfo[] | null;
  base_price: number | null;
  commission_rate: number;
  status: PensionStatus;
  is_flagship: boolean;
  sort_order: number;
  contact_phone: string | null;
  stay_type: StayType;
  stage: PensionStage;
  memo: string | null;
  naver_booking_url?: string | null;
  created_at: string;
  updated_at: string;
  units?: Unit[];
};

export type InquiryStatus = "pending" | "confirmed" | "completed" | "cancelled";

export type Inquiry = {
  id: string;
  pension_id: string | null;
  unit_id: string | null;
  unit_name: string | null;
  unit_price: number | null;
  guest_name: string;
  phone: string;
  email: string | null;
  check_in: string | null;
  check_out: string | null;
  guests: number | null;
  message: string | null;
  channel: string;
  course: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer: string | null;
  landing_path: string | null;
  status: InquiryStatus;
  admin_memo: string | null;
  reply_message: string | null;
  replied_at: string | null;
  quoted_amount: number | null;
  created_at: string;
  updated_at: string;
  pensions?: { name: string; slug: string } | null;
};

export type Visit = {
  id: number;
  path: string | null;
  channel: string | null;
  utm_source: string | null;
  session_id: string | null;
  course: string | null;
  created_at: string;
};

export type PartnerType = "pension" | "homeowner";
export type PartnerStatus = "new" | "contacted" | "proposal" | "contracted" | "closed";

export type PartnerInquiry = {
  id: string;
  partner_type: PartnerType;
  business_name: string | null;
  location: string | null;
  rooms: number | null;
  contact_name: string;
  phone: string;
  email: string | null;
  services: string[];
  message: string | null;
  channel: string;
  status: PartnerStatus;
  admin_memo: string | null;
  created_at: string;
  updated_at: string;
};
