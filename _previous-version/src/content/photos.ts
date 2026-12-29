export interface Photo { src: string; alt: string; caption?: string; ratio?: string }

/**
 * PLACEHOLDER: no photographs yet, so the photo section stays hidden.
 * Put approved pictures in public/photos and list them here. Each one is cut
 * into nine blades that shut into a picture as it scrolls into view.
 *
 *   { src: './photos/rooftop.jpg', alt: 'Dave on a rooftop at night', caption: 'Photo by …', ratio: '4/5' },
 */
export const photos: Photo[] = [];
