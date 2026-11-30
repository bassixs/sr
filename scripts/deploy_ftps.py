"""Constrained Explicit FTPS deployment; standard library only.

Nothing contacts Reg.ru unless --publish is supplied and live checks differ.
Passwords stay in memory via getpass (local TTY) or REGRU_PASSWORD in GitHub
Actions (--ci-env). Public deletion and dot-file writes are forbidden.
"""

import argparse
import ftplib
import getpass
import hashlib
import io
import os
import pathlib
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request

HOST = 'server193.hosting.reg.ru'
PORT = 21
USERNAME = 'u3596090'
SITE_CANDIDATES = ('www/star40.ru', '/www/star40.ru')
ALLOWED_EXTENSIONS = (
    '.html', '.js', '.css', '.png', '.svg', '.webp', '.jpg', '.jpeg',
    '.woff2', '.pdf', '.doc', '.docx', '.xml', '.txt', '.zip', '.json',
)
TEXT_VERIFY_EXTENSIONS = ('.html', '.xml', '.txt', '.json', '.svg')


class SafetyError(RuntimeError):
    pass


def require(condition, message):
    if not condition:
        raise SafetyError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise SafetyError('HTTP redirect refused')


def validate_relative_path(value):
    """Allow only clean POSIX relative dist paths without dot-segments or dot-files."""
    require(isinstance(value, str) and value and not value.startswith('/'), 'Relative path required')
    require(not any(c in value for c in '\\\x00\r\n\t%?|#;'), 'Unsafe path character')
    parts = value.split('/')
    for part in parts:
        require(part and part not in ('.', '..') and not part.startswith('.'),
                f'Forbidden path segment: {part}')
    return value


def public_download(path):
    require(isinstance(path, str) and path.startswith('/'), 'Public path must start with /')
    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ssl.create_default_context()),
        NoRedirect(),
    )
    with opener.open('https://star40.ru' + urllib.parse.quote(path), timeout=60) as response:
        return response.read()


def _poll_until(check, delays=(0, 1, 2)):
    for delay in delays:
        if delay:
            time.sleep(delay)
        try:
            if check():
                return True
        except Exception:
            pass
    return False


class ReusedSessionFTP_TLS(ftplib.FTP_TLS):
    """Strict TLS FTPS client reusing the control TLS session and forbidding deletions."""

    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(
                conn,
                server_hostname=self.host,
                session=getattr(self.sock, 'session', None),
            )
        return conn, size

    def delete(self, filename):
        raise SafetyError('Public deletion is forbidden')

    def rmd(self, dirname):
        raise SafetyError('Public deletion is forbidden')


def connect_ftps(ci_env=False):
    if ci_env:
        require(os.environ.get('GITHUB_ACTIONS') == 'true',
                'CI environment auth is only permitted inside GitHub Actions')
        password = os.environ.get('REGRU_PASSWORD', '')
        require(bool(password), 'REGRU_PASSWORD environment secret is missing or empty')
    else:
        require(sys.stdin.isatty(), 'Hidden password input requires an interactive console')
        password = getpass.getpass('Reg.ru password (hidden): ')

    ftps = ReusedSessionFTP_TLS(context=ssl.create_default_context(), timeout=60)
    try:
        ftps.connect(HOST, PORT)
        ftps.auth()
        ftps.login(USERNAME, password)
        ftps.prot_p()
        ftps.set_pasv(True)
    finally:
        password = None
    return ftps


class FtpsDeployer:
    """Safe incremental FTPS publisher preserving old assets and .htaccess."""

    def __init__(self, ftps, progress=None):
        self._ftps = ftps
        self._progress = progress or (lambda msg: None)
        self._site_root = None
        self._dir_cache = {}

    def _remote_path(self, rel, root=None):
        base = (root if root is not None else self._site_root).rstrip('/')
        return base if not rel else f'{base}/{rel}'

    def retr_bytes(self, rel, root=None):
        buf = io.BytesIO()
        self._ftps.retrbinary('RETR ' + self._remote_path(rel, root=root), buf.write)
        return buf.getvalue()

    def resolve_site_root(self):
        for candidate in SITE_CANDIDATES:
            try:
                index_bytes = self.retr_bytes('index.html', root=candidate)
                htaccess_bytes = self.retr_bytes('.htaccess', root=candidate)
            except ftplib.error_perm:
                continue
            self._site_root = candidate
            self._progress(f'Resolved site root: {candidate}')
            self._progress(f'Previous index.html SHA-256: {digest(index_bytes)}')
            self._progress(f'Server .htaccess SHA-256: {digest(htaccess_bytes)}')
            return candidate
        raise SafetyError('Could not locate site root containing both index.html and .htaccess')

    def list_dir_sizes(self, rel_dir):
        if rel_dir in self._dir_cache:
            return self._dir_cache[rel_dir]
        if rel_dir:
            validate_relative_path(rel_dir)
        remote_dir = self._remote_path(rel_dir)
        sizes = {}
        try:
            for name, facts in self._ftps.mlsd(remote_dir, facts=['type', 'size']):
                if name in ('.', '..'):
                    continue
                if facts.get('type') == 'file':
                    try:
                        sizes[name] = int(facts['size'])
                    except (KeyError, TypeError, ValueError):
                        sizes[name] = self._ftps.size(f'{remote_dir}/{name}')
        except ftplib.error_perm:
            try:
                entries = self._ftps.nlst(remote_dir)
            except ftplib.error_perm:
                entries = []
            for entry in entries:
                name = pathlib.PurePosixPath(entry).name
                if name in ('.', '..'):
                    continue
                remote_entry = f'{remote_dir}/{name}'
                try:
                    size = self._ftps.size(remote_entry)
                except ftplib.error_perm:
                    size = None
                if size is not None:
                    sizes[name] = size
        self._dir_cache[rel_dir] = sizes
        return sizes

    def ensure_dir(self, rel_dir):
        if not rel_dir:
            return
        validate_relative_path(rel_dir)
        current = self._site_root.rstrip('/')
        for part in rel_dir.split('/'):
            current = f'{current}/{part}'
            try:
                self._ftps.mkd(current)
            except ftplib.error_perm:
                # Ignore only if directory already exists (listable via nlst/mlsd).
                self._ftps.nlst(current)

    def plan_changes(self, dist):
        require(self._site_root is not None, 'Site root not resolved')
        dist_path = pathlib.Path(dist).resolve()
        require(dist_path.is_dir(), 'Dist directory does not exist')
        targets = []
        for local in sorted((p for p in dist_path.rglob('*') if p.is_file()),
                            key=lambda p: p.relative_to(dist_path).as_posix()):
            if local.name.startswith('.') or local.suffix.lower() not in ALLOWED_EXTENSIONS:
                continue
            rel = local.relative_to(dist_path).as_posix()
            validate_relative_path(rel)
            content = local.read_bytes()
            parent_rel = pathlib.PurePosixPath(rel).parent.as_posix()
            if parent_rel == '.':
                parent_rel = ''
            if rel.startswith('assets/'):
                existing_size = self.list_dir_sizes(parent_rel).get(local.name)
                if existing_size == len(content):
                    continue
            elif rel.startswith('docs/') or local.suffix.lower() in TEXT_VERIFY_EXTENSIONS:
                try:
                    remote_bytes = self.retr_bytes(rel)
                except ftplib.error_perm:
                    remote_bytes = None
                if remote_bytes is not None and digest(remote_bytes) == digest(content):
                    continue
            else:
                existing_size = self.list_dir_sizes(parent_rel).get(local.name)
                if existing_size == len(content):
                    continue
            targets.append(rel)
        return targets

    def publish(self, dist, targets):
        require(self._site_root is not None, 'Site root not resolved')
        dist_path = pathlib.Path(dist).resolve()
        require(targets and len(set(targets)) == len(targets), 'Explicit unique targets required')
        htaccess_before = digest(self.retr_bytes('.htaccess'))

        ordered = sorted(targets, key=lambda p: p == 'index.html')
        for rel in ordered:
            validate_relative_path(rel)
            local = (dist_path / rel).resolve()
            require(local.is_relative_to(dist_path) and local.is_file(), f'Invalid dist file: {rel}')
            require(local.suffix.lower() in ALLOWED_EXTENSIONS, f'Unsupported extension: {rel}')
            content = local.read_bytes()

            if rel == 'index.html':
                for resource in re.findall(r'(?:src|href)="(/assets/[^"?#]+)"', content.decode('utf-8')):
                    expected = (dist_path / resource[1:]).read_bytes()
                    require(_poll_until(lambda r=resource, e=expected: public_download(r) == e),
                            f'HTML resource not available over HTTPS: {resource}')

            parent_rel = pathlib.PurePosixPath(rel).parent.as_posix()
            if parent_rel != '.':
                self.ensure_dir(parent_rel)

            remote_target = self._remote_path(rel)
            self._ftps.storbinary('STOR ' + remote_target, io.BytesIO(content))
            require(self.retr_bytes(rel) == content, f'FTPS binary verification failed: {rel}')
            require(_poll_until(lambda r=rel, c=content: public_download('/' + r) == c),
                    f'Public HTTPS binary verification failed: /{rel}')
            self._progress(f'Published and verified: {rel} ({len(content)} bytes, sha256={digest(content)})')

        require(digest(self.retr_bytes('.htaccess')) == htaccess_before, 'Server .htaccess changed unexpectedly')


def live_site_matches(dist):
    """Check via read-only public HTTPS whether index.html, entry assets and docs already match dist."""
    dist_path = pathlib.Path(dist).resolve()
    index_path = dist_path / 'index.html'
    if not index_path.is_file():
        return False
    try:
        index_html = index_path.read_text(encoding='utf-8')
        candidates = ['index.html']
        for asset in re.findall(r'(?:src|href)="(/assets/[^"?#]+)"', index_html):
            rel = asset[1:]
            if rel not in candidates:
                candidates.append(rel)
        docs_dir = dist_path / 'docs'
        if docs_dir.is_dir():
            for doc in sorted((p for p in docs_dir.rglob('*') if p.is_file()),
                              key=lambda p: p.relative_to(dist_path).as_posix()):
                if not doc.name.startswith('.') and doc.suffix.lower() in ALLOWED_EXTENSIONS:
                    candidates.append(doc.relative_to(dist_path).as_posix())
        for rel in candidates:
            local = dist_path / rel
            if not local.is_file() or public_download('/' + rel) != local.read_bytes():
                return False
        return True
    except Exception:
        return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--publish', action='store_true', help='Perform an explicitly authorized release')
    parser.add_argument('--dist', default='dist')
    parser.add_argument('--ci-env', action='store_true',
                        help='Read REGRU_PASSWORD from environment inside GitHub Actions only')
    parser.add_argument('--skip-if-live-matches', action='store_true',
                        help='Exit 0 without FTPS login when public HTTPS bytes already match dist')
    args = parser.parse_args()
    require(args.publish, 'No action: --publish was not supplied')
    if args.skip_if_live_matches and live_site_matches(args.dist):
        print('Live site already matches dist; skipping FTPS backup/diff and publication.', flush=True)
        return

    ftps = connect_ftps(ci_env=args.ci_env)
    try:
        deployer = FtpsDeployer(ftps, progress=lambda m: print(m, flush=True))
        deployer.resolve_site_root()
        targets = deployer.plan_changes(args.dist)
        if not targets:
            print('No changed files to publish on FTPS.', flush=True)
            return
        print('Publishing files:', ', '.join(targets), flush=True)
        deployer.publish(args.dist, targets)
        print('Publication bytes verified over FTPS and public HTTPS.', flush=True)
    finally:
        try:
            ftps.quit()
        except Exception:
            pass


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('Deployment stopped:', str(error) if isinstance(error, SafetyError) else type(error).__name__, flush=True)
        raise SystemExit(1)
