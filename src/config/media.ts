/**
 * OWNER MEDIA SETTINGS (optional)
 *
 * Photos: put 1.jpg, 2.jpg, 3.jpg … in public/assets/images. They appear in the
 * "Experience the Journey" section automatically, in number order.
 * Videos: put 1.mp4, 2.mp4 … in public/assets/videos (optional poster: 1.jpg in the
 * same videos folder). They appear automatically too.
 *
 * Use this file only to add descriptions. They improve accessibility and search results.
 */

export interface PhotoDetails {
  /** Describe what the photo shows, for people using screen readers. */
  alt: string;
  /** Optional short caption shown under the photo. */
  caption?: string;
}

export interface VideoDetails {
  title: string;
  description?: string;
}

export const mediaConfig: {
  ownerPortrait: string;
  photos: Record<string, PhotoDetails>;
  videos: Record<string, VideoDetails>;
  models: Record<'alto' | 'wagonr', { rotationY: number }>;
} = {
  /**
   * Number of the photo to show as the owner's portrait in the About section,
   * e.g. '7' for images/7.jpg. Leave empty for the placeholder. That photo is then
   * not repeated in the gallery.
   */
  ownerPortrait: '',

  photos: {
    // '1': { alt: 'Learner practising steering on the training ground', caption: 'Week one practice' },
  },

  videos: {
    '1': { title: 'The road ahead' },
    '2': { title: 'First gear' },
    '3': { title: 'Parking practice' },
  },

  /**
   * If a supplied 3D model faces the wrong way, turn it here (radians):
   * Math.PI = half turn, Math.PI / 2 = quarter turn.
   */
  models: {
    alto: { rotationY: 0 },
    wagonr: { rotationY: 0 },
  },
};