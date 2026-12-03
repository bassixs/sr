"""Post-deploy NoRedirect HTTP/HTTPS verification for all 15 SSG routes, redirects, 404 and docs."""

import argparse
import hashlib
import pathlib
import re
import ssl
import sys
import urllib.error
import urllib.request

ROUTES = [
    '/',
    '/about',
    '/treatment',
    '/procedures',
    '/doctors',
    '/stay',
    '/prepare',
    '/prices',
    '/official',
    '/news',
    '/contacts',
    '/privacy',
    '/accessibility',
    '/quality',
    '/anti-corruption',
]

DOCS = [
    '/docs/grafik-zaezdov-2027.pdf',
    '/docs/grafik-zaezdov-2026.pdf',
    '/docs/preyskurant-2026.pdf',
]


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch_raw(url, opener):
    request = urllib.request.Request(url, method='GET', headers={'User-Agent': 'star40-verify/1.0'})
    try:
        with opener.open(request, timeout=30) as response:
            return response.status, response.headers.get('Content-Type', ''), response.headers.get('Location', ''), response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get('Content-Type', ''), error.headers.get('Location', ''), error.read()


def sha256_hex(data):
    return hashlib.sha256(data).hexdigest()


def visible_text_len(html):
    m = re.search(r'<div id="root" data-build-date="\d{4}-\d{2}-\d{2}">([\s\S]*)<\/div>\s*<\/body>', html)
    if not m:
        return 0
    inner = re.sub(r'<script[\s\S]*?</script>', ' ', m.group(1), flags=re.I)
    inner = re.sub(r'<style[\s\S]*?</style>', ' ', inner, flags=re.I)
    inner = re.sub(r'<[^>]+>', ' ', inner)
    return len(re.sub(r'\s+', ' ', inner).strip())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', default='dist')
    parser.add_argument('--base-url', default='https://star40.ru')
    parser.add_argument('--skip-www-and-http', action='store_true',
                        help='Skip www/http/htaccess checks when testing against localhost')
    args = parser.parse_args()

    dist_dir = pathlib.Path(args.dist).resolve()
    base_url = args.base_url.rstrip('/')
    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ssl.create_default_context()),
        NoRedirect(),
    )

    seen_titles = set()
    seen_descriptions = set()
    seen_canonicals = set()

    # 1. All 15 canonical SSG routes (HTTP 200, SHA-256, raw HTML without JS, metadata, Schema.org)
    for route in ROUTES:
        url = base_url + route
        status, ctype, location, body = fetch_raw(url, opener)
        assert status == 200, f'{url}: expected 200, got {status} (Location={location})'
        assert 'text/html' in ctype.lower(), f'{url}: unexpected Content-Type {ctype}'

        rel = 'index.html' if route == '/' else f'{route.lstrip("/")}/index.html'
        expected_bytes = (dist_dir / rel).read_bytes()
        assert sha256_hex(body) == sha256_hex(expected_bytes), (
            f'{url}: SHA-256 mismatch {sha256_hex(body)} != {sha256_hex(expected_bytes)}'
        )

        html = body.decode('utf-8')
        assert visible_text_len(html) > 500, f'{url}: insufficient visible raw HTML text without JS'
        assert '<h1' in html, f'{url}: missing <h1> in raw HTML'

        title = re.search(r'<title>([\s\S]*?)</title>', html).group(1).strip()
        desc = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', html).group(1).strip()
        canonical = re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', html).group(1).strip()
        expected_canonical = 'https://star40.ru/' if route == '/' else f'https://star40.ru{route}'
        assert canonical == expected_canonical, f'{url}: wrong canonical {canonical}'
        assert title not in seen_titles, f'Duplicate title on {route}: {title}'
        assert desc not in seen_descriptions, f'Duplicate description on {route}: {desc}'
        assert canonical not in seen_canonicals, f'Duplicate canonical on {route}: {canonical}'
        seen_titles.add(title)
        seen_descriptions.add(desc)
        seen_canonicals.add(canonical)

        assert '"@type":"MedicalOrganization"' in html, f'{url}: missing MedicalOrganization'
        assert '"@type":"WebSite"' in html, f'{url}: missing WebSite'
        assert '"@type":"WebPage"' in html, f'{url}: missing WebPage'
        if route != '/':
            assert '"@type":"BreadcrumbList"' in html, f'{url}: missing BreadcrumbList'

        print(f'OK 200 {route} sha256={sha256_hex(body)[:12]}...')

    # 2. Canonical 301 redirects (strictly WITHOUT following redirects)
    redirect_prefix = '' if args.skip_www_and_http else 'https://star40.ru'
    redirect_checks = [
        (f'{base_url}/index.html', f'{redirect_prefix}/'),
        (f'{base_url}/prices/index.html', f'{redirect_prefix}/prices'),
        (f'{base_url}/prices/', f'{redirect_prefix}/prices'),
        (f'{base_url}/about/', f'{redirect_prefix}/about'),
    ]
    if not args.skip_www_and_http:
        redirect_checks.extend([
            ('https://www.star40.ru/', 'https://star40.ru/'),
            ('https://www.star40.ru/prices', 'https://star40.ru/prices'),
        ])
        status, _, loc, _ = fetch_raw('http://star40.ru/', opener)
        assert status == 301 and loc in ('https://star40.ru/', 'https://star40.ru:443/'), (
            f'http://star40.ru/: expected 301 to https://star40.ru/, got {status} {loc}'
        )
        print(f'OK 301 http://star40.ru/ -> {loc}')

    for src, expected_loc in redirect_checks:
        status, _, loc, _ = fetch_raw(src, opener)
        assert status == 301, f'{src}: expected 301, got {status}'
        assert loc == expected_loc, f'{src}: expected Location {expected_loc}, got {loc}'
        print(f'OK 301 {src} -> {loc}')

    # 3. Real HTTP 404 (no soft-404) & .htaccess protection
    nf_url = f'{base_url}/nonexistent-seo-check-404'
    status, _, _, body = fetch_raw(nf_url, opener)
    assert status == 404, f'{nf_url}: expected 404, got {status}'
    nf_html = body.decode('utf-8')
    assert '<meta name="robots" content="noindex"' in nf_html, f'{nf_url}: missing noindex'
    assert 'Такой страницы пока нет' in nf_html, f'{nf_url}: missing 404 heading'
    assert 'rel="canonical"' not in nf_html, f'{nf_url}: canonical must be absent on 404'
    print(f'OK 404 {nf_url}')

    if not args.skip_www_and_http:
        ht_status, _, _, _ = fetch_raw(f'{base_url}/.htaccess', opener)
        assert ht_status in (403, 404), f'/.htaccess must not be public (got {ht_status})'
        print(f'OK {ht_status} /.htaccess protected')

    # 4. robots.txt, sitemap.xml & official PDFs
    for seo_rel in ('/robots.txt', '/sitemap.xml'):
        status, _, _, body = fetch_raw(base_url + seo_rel, opener)
        assert status == 200, f'{seo_rel}: expected 200, got {status}'
        expected = (dist_dir / seo_rel.lstrip('/')).read_bytes()
        assert sha256_hex(body) == sha256_hex(expected), f'{seo_rel}: bytes mismatch live vs dist'
        print(f'OK 200 {seo_rel} sha256={sha256_hex(body)[:12]}...')

    for doc in DOCS:
        status, ctype, _, body = fetch_raw(base_url + doc, opener)
        assert status == 200, f'{doc}: expected 200, got {status}'
        assert 'application/pdf' in ctype.lower(), f'{doc}: unexpected Content-Type {ctype}'
        assert body.startswith(b'%PDF-'), f'{doc}: invalid PDF header'
        print(f'OK 200 {doc} bytes={len(body)}')

    print('LIVE SEO VERIFICATION PASSED')


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(f'LIVE SEO VERIFICATION FAILED: {exc}', file=sys.stderr)
        raise SystemExit(1)
