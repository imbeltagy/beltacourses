const ALLOWED_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];

/** The link as it is saved, with `https://` added to a bare domain. `null` when it is not a link. */
export function normalizeLink(value: string): string | null {
  const link = value.trim();
  if (link === "" || /\s/.test(link)) return null;
  if (/^[/#]/.test(link)) return link;

  const hasProtocol = /^(https?:\/\/|mailto:|tel:)/i.test(link);
  const url = hasProtocol ? link : `https://${link}`;
  if (!URL.canParse(url)) return null;

  const { protocol, hostname, pathname } = new URL(url);
  if (!ALLOWED_PROTOCOLS.includes(protocol)) return null;

  // `mailto:` and `tel:` have no host, only a path.
  if (!hostname) return pathname ? url : null;

  return hostname.includes(".") || hostname === "localhost" ? url : null;
}
