import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge must know the custom design tokens in tailwind.config.js. Otherwise a named
 * font size such as `text-label-sm` is mistaken for a text colour and dropped when merged with
 * `text-primary` (and vice versa).
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display',
            'display-mobile',
            'headline-lg',
            'headline-lg-mobile',
            'headline-md',
            'headline-sm',
            'title-lg',
            'title-md',
            'body-lg',
            'body-md',
            'body-sm',
            'label-lg',
            'label-md',
            'label-sm',
          ],
        },
      ],
      shadow: [{ shadow: ['coffee', 'glow', 'raised', 'overlay'] }],
    },
  },
});

/**
 * Merges Tailwind CSS class names efficiently avoiding specificity conflicts.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
