# MANIFEST Website

Static website for MANIFEST.

## Deployment

The live site is published by GitHub Pages from the **`arena/4b06ae37-manifest-website`** branch:

<https://tianabizna-ctrl.github.io/MANIFEST-WEBSITE/>

`main` is not deployed. Make changes against the published branch (preferably through a pull request), or they will not appear on the live site.

## Run locally

From this directory, start any local web server. For example, with Python:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000> in a browser.

## Images

Photos are served through responsive `<picture>` elements. The browser downloads a WebP variant from `assets/img/responsive/`; the original JPEG in `assets/img/photos/` stays as the fallback and is what the lightbox opens.

After adding or replacing a photo, regenerate the variants:

```bash
python3 tools/build-responsive-images.py
python3 tools/build-responsive-images.py --check
```

The script requires Python 3 and Pillow with WebP support.

## Pages

- Home
- About
- Programmes
- Events
- Gallery
- Get involved
- Nid de l'Espoir
