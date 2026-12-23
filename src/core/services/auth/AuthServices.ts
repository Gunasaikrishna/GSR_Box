/**
 * AUTH SERVICES: OTP, logins and registration (both apps). No token needed.
 * Called only from store/actions/auth/AuthActions.ts:  SendOtp(BASE_URL, phone)
 */
import { EP } from '../../constants/ApiEndpoints';
import {
  AdminTokenDto, CustomerTokenDto, DeliveryTokenDto, LatLng, RiderSignup, SendOtpDto, VendorSignup, VendorTokenDto,
} from '../../types/api';
import Services from '../httpServices';
import { toServiceType, toVehicleType } from '../mappers';

// ---------- customer (mobile + OTP)
export const SendOtp = (BASE_URL: string, phone: string) =>
  Services.httpPost<SendOtpDto>(`${BASE_URL}${EP.auth.sendOtp}`, { phone });

export const VerifyOtp = (BASE_URL: string, phone: string, otp: string) =>
  Services.httpPost<CustomerTokenDto>(`${BASE_URL}${EP.auth.verifyOtp}`, { phone, otp });

// ---------- partner app logins
export const AdminLogin = (BASE_URL: string, email: string, password: string) =>
  Services.httpPost<AdminTokenDto>(`${BASE_URL}${EP.auth.adminLogin}`, { email, password });

export const VendorLogin = (BASE_URL: string, username: string, password: string) =>
  Services.httpPost<VendorTokenDto>(`${BASE_URL}${EP.auth.vendorLogin}`, { username, password });

export const DeliveryLogin = (BASE_URL: string, username: string, password: string) =>
  Services.httpPost<DeliveryTokenDto>(`${BASE_URL}${EP.auth.deliveryLogin}`, { username, password });

// ---------- registration
export const VendorRegister = (BASE_URL: string, f: VendorSignup, at: LatLng) =>
  Services.httpPost<VendorTokenDto>(`${BASE_URL}${EP.auth.vendorRegister}`, {
    password: f.password,
    owner_name: f.owner,
    business_name: f.business,
    phone: f.phone,
    service_type: toServiceType(f.category),
    address_line: f.address,
    area: f.area,
    city: 'Hyderabad',
    latitude: at.lat,
    longitude: at.lng,
    gst_number: f.gstin || null,
    fssai_number: f.fssai || null,
    pan_number: f.pan || null,
    bank_account_number: f.account || null,
    bank_ifsc: f.ifsc || null,
    bank_account_name: f.owner,
    emoji: f.emoji,
    color_hex: f.color,
  });

export const DeliveryRegister = (BASE_URL: string, f: RiderSignup, at: LatLng) =>
  Services.httpPost<DeliveryTokenDto>(`${BASE_URL}${EP.auth.deliveryRegister}`, {
    password: f.password,
    full_name: f.name,
    phone: f.phone,
    area: f.area,
    city: 'Hyderabad',
    latitude: at.lat,
    longitude: at.lng,
    vehicle_type: toVehicleType(f.vehicle),
    vehicle_number: f.vehicle === 'Cycle' ? null : f.vehicleNo || null,
    driving_license_number: f.dl || null,
    aadhaar_last4: f.aadhaar ? f.aadhaar.replace(/\D/g, '').slice(-4) : null,
    upi_id: f.upi || null,
  });
