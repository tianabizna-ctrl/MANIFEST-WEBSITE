#!/usr/bin/env python3
"""Build the site's responsive WebP previews. Requires Python and Pillow with WebP support."""

import argparse
from collections import Counter
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlsplit

from PIL import Image, ImageOps, features

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = Path('assets/img/responsive')
LOGO = 'assets/img/logo.png'
PHOTO = re.compile(r'assets/img/photos/[a-zA-Z0-9_.-]+\.jpe?g\Z', re.IGNORECASE)
GENERATED = re.compile(r'<picture class="responsive-photo"><source [^>]+>(<img\b[^>]+>)</picture>')
VOID_TAGS = set('area base br col embed hr img input link meta param source track wbr'.split())

# These hints mirror the layout breakpoints in style.css and gallery.css. Browsers
# that support auto sizing can measure the actual slot for lazy-loaded photos.
SIZES = {
    'hero-story': '(max-width: 640px) calc(100vw - 36px), (max-width: 740px) calc(100vw - 48px), min(52vw, 620px)',
    'split': '(max-width: 640px) calc(100vw - 36px), (max-width: 900px) calc(100vw - 48px), min(48vw, 570px)',
    'featured-story': '(max-width: 620px) calc(100vw - 36px), min(43vw, 494px)',
    'journal-feature': '(max-width: 620px) calc(50vw - 22px), min(30vw, 340px)',
    'cover-image': '(max-width: 440px) calc(100vw - 36px), (max-width: 800px) calc(50vw - 32px), min(33vw, 378px)',
    'photo-series': '(max-width: 800px) calc(50vw - 30px), min(33vw, 384px)',
    'grid': '(max-width: 380px) calc(100vw - 36px), (max-width: 640px) calc(50vw - 23px), min(33vw, 384px)',
    'cards-4': '(max-width: 640px) calc(100vw - 36px), (max-width: 1080px) calc(50vw - 32px), min(25vw, 276px)',
    'cards-3': '(max-width: 640px) calc(100vw - 36px), min(33vw, 376px)',
    'about-photo-card': '(max-width: 640px) calc(100vw - 36px), (max-width: 980px) calc(50vw - 36px), min(33vw, 374px)',
    'tile': '(max-width: 640px) 50vw, min(25vw, 294px)',
    'photo-row': '(max-width: 900px) calc(50vw - 28px), min(25vw, 282px)',
}
DEFAULT_SIZES = '(max-width: 640px) calc(100vw - 36px), min(50vw, 590px)'
WIDE_LAYOUTS = {'hero-story', 'split', 'featured-story', 'default'}


def set_dimensions(tag, width, height):
    """Remove stale dimensions and append the current intrinsic size."""
    tag = re.sub(r'''\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)''', '', tag, flags=re.I)
    end = '/>' if tag.endswith('/>') else '>'
    return f'{tag[:-len(end)].rstrip()} width="{width}" height="{height}"{end}'


class PagePhotos(HTMLParser):
    def __init__(self, html, variants, counts):
        super().__init__(convert_charrefs=False)
        self.html = html
        self.variants = variants
        self.counts = counts
        self.line_starts = [0, *(match.end() for match in re.finditer('\n', html))]
        self.ancestors = []
        self.edits = []
        self.feed(html)
        self.close()

    def add_dimensions(self, attrs):
        attrs = dict(attrs)
        src = attrs.get('src', '')
        tag = self.get_starttag_text()
        if PHOTO.fullmatch(src):
            classes = set().union(*(classes for _, classes in self.ancestors))
            if 'journal-feature' in classes and attrs.get('fetchpriority') == 'high':
                classes.add('featured-story')
            layout = next((name for name in SIZES if name in classes), 'default')
            width, height, candidates = self.variants(src, layout in WIDE_LAYOUTS)
            sizes = SIZES.get(layout, DEFAULT_SIZES)
            if attrs.get('loading') == 'lazy':
                sizes = 'auto, ' + sizes
            srcset = ', '.join(f'{path.as_posix()} {width}w' for width, path in candidates)
            replacement = (
                '<picture class="responsive-photo">'
                f'<source type="image/webp" srcset="{srcset}" sizes="{sizes}">'
                f'{set_dimensions(tag, width, height)}</picture>'
            )
            self.counts['photos'] += 1
        elif src == LOGO or urlsplit(src).path.endswith('/' + LOGO):
            with Image.open(ROOT / LOGO) as logo:
                replacement = set_dimensions(tag, *logo.size)
            self.counts['logos'] += 1
        else:
            return
        line, column = self.getpos()
        start = self.line_starts[line - 1] + column
        self.edits.append((start, start + len(tag), replacement))

    def handle_starttag(self, tag, attrs):
        if tag == 'img':
            self.add_dimensions(attrs)
        if tag not in VOID_TAGS:
            self.ancestors.append((tag, set((dict(attrs).get('class') or '').split())))

    def handle_startendtag(self, tag, attrs):
        if tag == 'img':
            self.add_dimensions(attrs)

    def handle_endtag(self, tag):
        for index in range(len(self.ancestors) - 1, -1, -1):
            if self.ancestors[index][0] == tag:
                del self.ancestors[index:]
                break

    def render(self):
        result = []
        cursor = 0
        for start, end, replacement in self.edits:
            result.extend((self.html[cursor:start], replacement))
            cursor = end
        result.append(self.html[cursor:])
        return ''.join(result)


def build(check):
    if not features.check('webp'):
        raise SystemExit('Pillow with WebP support is required.')

    metrics = {}

    @lru_cache(maxsize=None)
    def variants(src, wide):
        source = ROOT / src
        with Image.open(source) as original:
            image = ImageOps.exif_transpose(original).convert('RGB')
        widths = (320, 480, 768, 1200) if wide else (320, 480, 768)
        candidates = []
        for width in sorted({min(width, image.width) for width in widths}):
            height = max(1, round(image.height * width / image.width))
            path = OUTPUT / f'{source.stem}-{width}.webp'
            target = ROOT / path
            if check:
                with Image.open(target) as encoded:
                    if encoded.format != 'WEBP' or encoded.size != (width, height):
                        raise SystemExit(f'Invalid image variant: {path}')
                    encoded.load()
            elif path not in metrics:
                target.parent.mkdir(parents=True, exist_ok=True)
                resized = image.resize((width, height), Image.Resampling.LANCZOS)
                resized.save(target, format='WEBP', quality=80, method=6)
            metrics[path] = target.stat().st_size
            candidates.append((width, path))
        return image.width, image.height, candidates

    counts = Counter()
    for page in sorted(ROOT.glob('*.html')):
        original = page.read_text(encoding='utf-8')
        unwrapped = GENERATED.sub(r'\1', original)
        updated = PagePhotos(unwrapped, variants, counts).render()
        if updated == original:
            continue
        if check:
            raise SystemExit(f'Responsive image markup is out of date: {page.name}')
        page.write_text(updated, encoding='utf-8')

    if not metrics:
        raise SystemExit('No photo variants were found.')
    print(f'{counts["photos"]} photo tags, {counts["logos"]} logos; '
          f'{len(metrics)} WebP files ({sum(metrics.values()) / 1048576:.2f} MiB total).')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='verify markup and variants without changing files')
    build(parser.parse_args().check)
