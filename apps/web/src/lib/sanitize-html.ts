import sanitizeHtml from 'sanitize-html';

export { getSafeRedirectPath } from './utils';

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'blockquote',
  'pre',
  'code',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'span',
  'div',
];

const SAFE_URL_REGEX = /^(?:https?:\/\/|mailto:|\/(?!\/))/i;

/**
 * Sanitizes backend-supplied HTML with a strict allowlist of formatting tags and attributes.
 * Independently enforces safe URLs (https/http/mailto/relative) and blocks scripts, iframes, styles, and event handlers.
 */
export function sanitizeRichHtml(dirtyHtml: string | null | undefined): string {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') {
    return '';
  }

  return sanitizeHtml(dirtyHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      a: ['http', 'https', 'mailto'],
      img: ['http', 'https'],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    nonTextTags: ['style', 'script', 'textarea', 'option', 'noscript'],
    transformTags: {
      a: (_tagName, attribs) => {
        const href = (attribs.href || '').trim();
        if (!SAFE_URL_REGEX.test(href)) {
          return {
            tagName: 'a',
            attribs: {},
          };
        }
        const nextAttribs: Record<string, string> = {
          href,
          rel: 'noopener noreferrer',
        };
        if (/^https?:\/\//i.test(href)) {
          nextAttribs.target = '_blank';
        }
        if (attribs.title) {
          nextAttribs.title = attribs.title;
        }
        return {
          tagName: 'a',
          attribs: nextAttribs,
        };
      },
      img: (_tagName, attribs) => {
        const src = (attribs.src || '').trim();
        const nextAttribs: Record<string, string> = {};
        if (SAFE_URL_REGEX.test(src)) {
          nextAttribs.src = src;
        }
        if (attribs.alt) nextAttribs.alt = attribs.alt;
        if (attribs.title) nextAttribs.title = attribs.title;
        if (attribs.width) nextAttribs.width = attribs.width;
        if (attribs.height) nextAttribs.height = attribs.height;
        return {
          tagName: 'img',
          attribs: nextAttribs,
        };
      },
    },
  });
}
