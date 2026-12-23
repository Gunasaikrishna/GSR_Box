/**
 * DELIVERY PARTNER SERVICES: endpoints used by riders in the AnniGo Partner app.
 * Called only from store/actions/delivery/DeliveryActions.ts:  DeliveryProfile(BASE_URL)
 */
import { EP } from '../../constants/ApiEndpoints';
import {
  DeliverDto, DeliveryDashboardDto, DeliveryOfferDto, DeliveryPartnerDto, LatLng, MsgDto, OrderDto, PageDto, RemitDto, WalletDto,
} from '../../types/api';
import Services from '../httpServices';

// ---------- account & status
export const DeliveryProfile = (BASE_URL: string) =>
  Services.httpGetToken<DeliveryPartnerDto>(`${BASE_URL}${EP.delivery.me}`);

/** today / 7 days / all-time deliveries and earnings, rating */
export const DeliveryDashboard = (BASE_URL: string) =>
  Services.httpGetToken<DeliveryDashboardDto>(`${BASE_URL}${EP.delivery.dashboard}`);

export const DeliveryToggleOnline = (BASE_URL: string, online: boolean, at: LatLng) =>
  Services.httpPostToken<{ is_online: boolean; message: string }>(
    `${BASE_URL}${EP.delivery.toggleOnline}`, { latitude: at.lat, longitude: at.lng }, { is_online: online },
  );

export const DeliveryUpdateLocation = (BASE_URL: string, at: LatLng) =>
  Services.httpPostToken<{ ok: boolean }>(`${BASE_URL}${EP.delivery.location}`, { latitude: at.lat, longitude: at.lng });

// ---------- delivery requests (offers)
export const DeliveryOffers = (BASE_URL: string) =>
  Services.httpGetToken<DeliveryOfferDto[]>(`${BASE_URL}${EP.delivery.offers}`);

export const DeliveryAcceptOffer = (BASE_URL: string, assignmentId: number) =>
  Services.httpPostToken<OrderDto>(`${BASE_URL}${EP.delivery.acceptOffer(assignmentId)}`);

export const DeliveryDeclineOffer = (BASE_URL: string, assignmentId: number, reason?: string) =>
  Services.httpPostToken<MsgDto>(`${BASE_URL}${EP.delivery.declineOffer(assignmentId)}`, { reason: reason ?? null });

// ---------- deliveries
export const DeliveryOrders = (BASE_URL: string) =>
  Services.httpGetToken<PageDto<OrderDto>>(`${BASE_URL}${EP.delivery.orders}`, { status: 'all', full: true, page_size: 100 });

export const DeliveryPickedUp = (BASE_URL: string, orderServerId: number) =>
  Services.httpPostToken<OrderDto>(`${BASE_URL}${EP.delivery.pickedUp(orderServerId)}`);

/** the server checks the customer's OTP */
export const DeliveryComplete = (BASE_URL: string, orderServerId: number, otp: string) =>
  Services.httpPostToken<DeliverDto>(`${BASE_URL}${EP.delivery.deliver(orderServerId)}`, { otp });

// ---------- wallet & COD cash
export const DeliveryWallet = (BASE_URL: string) =>
  Services.httpGetToken<WalletDto>(`${BASE_URL}${EP.delivery.wallet}`, { page_size: 500 });

export const DeliveryRemitCod = (BASE_URL: string, amount: number, method: 'upi_qr' | 'wallet_deduction') =>
  Services.httpPostToken<RemitDto>(`${BASE_URL}${EP.delivery.remit}`, { amount, method });

export const DeliveryConfirmRemit = (BASE_URL: string, remittanceId: number, upiReference: string) =>
  Services.httpPostToken<RemitDto>(`${BASE_URL}${EP.delivery.remitConfirm(remittanceId)}`, { upi_reference: upiReference });
