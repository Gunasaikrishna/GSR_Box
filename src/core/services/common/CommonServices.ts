/**
 * COMMON SERVICES: public endpoints both apps use (no login needed).
 * Called only from store/actions/common/CommonActions.ts:  AppConfig(BASE_URL)
 */
import { EP } from '../../constants/ApiEndpoints';
import { AppConfigDto } from '../../types/api';
import Services from '../httpServices';

/** service categories (names, taglines, colours), GST %, COD limit, company UPI */
export const AppConfig = (BASE_URL: string) => Services.httpGet<AppConfigDto>(`${BASE_URL}${EP.common.appConfig}`);
