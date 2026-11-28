import { createClient, type SanityClient } from '@sanity/client';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID as string | undefined;
const dataset = (import.meta.env.PUBLIC_SANITY_DATASET as string | undefined) ?? 'production';

/** true when Sanity env vars are set, otherwise the site builds from mock data */
export const sanityEnabled = Boolean(projectId);

export const sanityClient: SanityClient | null = sanityEnabled
  ? createClient({
      projectId: projectId!,
      dataset,
      apiVersion: '2026-07-01',
      // Direct API instead of the CDN: builds are rare and must always get
      // fresh data (the CDN can lag right after publishing)
      useCdn: false,
    })
  : null;

const builder = sanityClient ? createImageUrlBuilder(sanityClient) : null;

/** CDN URL for a Sanity image, or null when Sanity is off or the image is not set */
export function sanityImageUrl(
  source: SanityImageSource | null | undefined,
  width?: number,
): string | null {
  if (!builder || !source) return null;
  const image = builder.image(source).auto('format');
  return (width === undefined ? image : image.width(width)).url();
}
