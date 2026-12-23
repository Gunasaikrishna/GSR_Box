/** Delivery partner (rider) screens in AnniGo Partner: responses. */
import { OrderDto } from './CommonTypes';

/** GET /delivery/offers item: a live delivery request */
export interface DeliveryOfferDto {
  assignment_id: number;
  order_id: number;
  order_number: string;
  earning: number;
  expires_at: string;
  offered_at: string;
  seconds_left: number;
  order: OrderDto;
}

export interface WalletTxnDto {
  id: number;
  /** delivery_earning | incentive | adjustment | cod_collected | cod_remitted | cod_adjusted | payout */
  type: string;
  wallet_delta: number;
  cash_delta: number;
  wallet_balance_after: number;
  cash_in_hand_after: number;
  order_id: number | null;
  note: string | null;
  created_at: string;
}

export interface WalletDto {
  wallet_balance: number;
  cash_in_hand: number;
  net_payable_to_you: number;
  cash_limit: number;
  /** riders pay COD cash back to this UPI ID */
  company_upi: { vpa: string; name: string };
  transactions: WalletTxnDto[];
}

export interface DeliveryPeriodDto {
  deliveries: number;
  earnings: number;
}

/** GET /delivery/dashboard */
export interface DeliveryDashboardDto {
  name: string;
  is_online: boolean;
  is_busy: boolean;
  rating: number;
  rating_count: number;
  total_deliveries: number;
  /** by delivery time from local midnight: today, last 7 days, all time */
  periods: { today: DeliveryPeriodDto; week: DeliveryPeriodDto; all: DeliveryPeriodDto };
  wallet_balance: number;
  cash_in_hand: number;
  cash_limit: number;
}

export interface RemitDto {
  remittance_id: number;
  status: string;
  amount: number;
}

export interface DeliverDto {
  order: OrderDto;
  earning: number;
}
