/**
 * ACTIONS: the only thing screens call for backend work. One folder per user type:
 *
 *   screen  ->  store/actions/<role>/*Actions  ->  services/<role>/*Services  ->  services/httpServices  ->  backend
 *              (dispatch, map, save in Redux)     (endpoint + body + types)      (global client)
 *
 * Screens import from 'store/actions', e.g.
 *   import { VendorAcceptAction } from '../../store/actions';
 *   const ok = await dispatch(VendorAcceptAction(order.id));
 */
export * from './common/CommonActions';
export * from './auth/AuthActions';
export * from './customer/CustomerActions';
export * from './vendor/VendorActions';
export * from './delivery/DeliveryActions';
export * from './admin/AdminActions';
export { errorMessage } from './helpers';
export type { RiderSignup, VendorSignup, RazorpayPayload } from '../../types/api';
