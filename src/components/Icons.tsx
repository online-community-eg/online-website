import { brandIcons, type BrandName } from "./brand-icons";

/** ONLINE logo image from /public/icon-512.png. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <img
      src="/icon-512.png"
      alt=""
      aria-hidden
      width={size * 2}
      height={size}
      className="logo-mark"
    />
  );
}

export function BrandIcon({ name, size = 20 }: { name: BrandName; size?: number }) {
  const icon = brandIcons[name];
  return (
    <svg width={size} height={size} viewBox={icon.viewBox} fill="currentColor" aria-hidden>
      <path d={icon.path} />
    </svg>
  );
}
