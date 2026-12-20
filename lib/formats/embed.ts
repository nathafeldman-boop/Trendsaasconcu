// The platform's own player for a format that links to the original post.
export function embedUrl(source: string | null | undefined): string | null {
  if (!source) return null;
  const tiktok = /tiktok\.com\/@[^/]+\/(?:video|photo)\/(\d+)/.exec(source);
  if (tiktok) return `https://www.tiktok.com/player/v1/${tiktok[1]}?rel=0&description=0&music_info=0`;
  const insta = /instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/.exec(source);
  if (insta) return `https://www.instagram.com/reel/${insta[1]}/embed`;
  return null;
}
