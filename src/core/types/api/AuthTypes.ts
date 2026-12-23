/** Login, OTP and registration: request bodies and responses. */
import { Category, Rider } from '../index';
import { DeliveryPartnerDto, TokenDto, VendorDto } from './CommonTypes';

export interface SendOtpDto {
  success: boolean;
  message: string;
  expires_in: number;
  /** debug servers only */
  dev_otp?: string;
}

/** CustomerOut + is_new_user (verify-otp profile) */
export interface CustomerProfileDto {
  id: number;
  phone: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
  is_new_user?: boolean;
}

export interface AdminProfileDto {
  id: number;
  email: string;
  full_name: string;
  role: string;
}

export type CustomerTokenDto = TokenDto<CustomerProfileDto>;
export type VendorTokenDto = TokenDto<VendorDto>;
export type DeliveryTokenDto = TokenDto<DeliveryPartnerDto>;
export type AdminTokenDto = TokenDto<AdminProfileDto>;

/** vendor registration form (app field names) */
export interface VendorSignup {
  business: string;
  category: Category;
  area: string;
  address: string;
  owner: string;
  phone: string;
  gstin?: string;
  fssai?: string;
  pan?: string;
  account?: string;
  ifsc?: string;
  password: string;
  emoji?: string;
  color?: string;
}

/** delivery partner registration form (app field names) */
export interface RiderSignup {
  name: string;
  phone: string;
  area: string;
  vehicle: Rider['vehicle'];
  vehicleNo: string;
  dl: string;
  aadhaar: string;
  upi: string;
  password: string;
}
