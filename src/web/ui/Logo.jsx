/* AnniGo brand — uses the official logo files in public/brand.
   - icon-512.png             app icon (gold "a" on AnniGo green)
   - annigo-logo.png          green wordmark, transparent background (light surfaces)
   - annigo-logo-white.png    white + gold wordmark, transparent background (dark surfaces)
   Tagline: "Everything you need. Just go Anni Go." */
export function LogoMark({ size = 40, className = '' }) {
  return <img className={`brand-mark ${className}`} src="/brand/icon-512.png" width={size} height={size} alt="AnniGo" />;
}

export default function Logo({ size = 40, tagline = true, light = false }) {
  const src = light ? '/brand/annigo-logo-white.png' : '/brand/annigo-logo.png';
  return (
    <span className={`brand ${light ? 'brand-light' : ''}`}>
      <img className="brand-word-img" src={src} height={size} width={size * 3} alt="AnniGo" />
      {tagline && <small className="brand-tag">Everything you need. <b>Just go Anni Go.</b></small>}
    </span>
  );
}
