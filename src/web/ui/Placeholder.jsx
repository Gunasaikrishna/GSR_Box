/** temporary screen while a page is being ported from the mobile app */
import { EmptyState } from './kit';

export default function Placeholder({ name }) {
  return <EmptyState emoji="🚧" title={name} message="This screen is being built." />;
}
