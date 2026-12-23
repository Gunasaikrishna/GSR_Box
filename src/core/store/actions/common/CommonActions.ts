/** COMMON ACTIONS: used by both apps (no login needed). */
import { BASE_URL } from '../../../constants/Config';
import { AppConfig as AppConfigService } from '../../../services/common/CommonServices';
import { mapAppConfig } from '../../../services/mappers';
import { setConfig } from '../../slices/remoteSlice';
import { Thunk } from '../helpers';

/** categories (names, taglines, colours), GST %, COD limit, company UPI. Cached: offline keeps the last copy. */
export const LoadAppConfigAction = (): Thunk<void> => async dispatch => {
  try {
    dispatch(setConfig(mapAppConfig(await AppConfigService(BASE_URL))));
  } catch {
    // offline: screens use the cached config
  }
};
