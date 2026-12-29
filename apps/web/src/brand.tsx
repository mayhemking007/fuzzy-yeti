export const brandMarkPath = "/brand/optimized/fuzzy-yeti.webp";
type ArtworkProps = {
  size: number;
  className?: string;
  alt?: string;
  loading?: "lazy" | "eager";
};
function Artwork({
  src,
  size,
  className,
  alt = "",
  loading,
  height = size,
}: { src: string; height?: number } & ArtworkProps) {
  return (
    <img
      style={{ objectFit: "contain" }}
      src={src}
      width={size}
      height={height}
      className={className}
      alt={alt}
      aria-hidden={!alt || undefined}
      loading={loading}
      decoding="async"
      draggable={false}
    />
  );
}
export function BrandMark(props: ArtworkProps) {
  return (
    <Artwork
      {...props}
      src={brandMarkPath}
      height={Math.round((props.size * 108) / 112)}
    />
  );
}
type Variant =
  | "book-lover"
  | "coffee-lover"
  | "confused"
  | "curious"
  | "friendly"
  | "messenger"
  | "writer";
export function YetiMascot({
  variant,
  ...props
}: ArtworkProps & { variant: Variant }) {
  return (
    <Artwork {...props} src={"/brand/optimized/yeti-" + variant + ".webp"} />
  );
}
