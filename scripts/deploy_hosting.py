"""Constrained ISPmanager deployment; standard library only, no arbitrary API CLI.

Nothing contacts the host unless --publish is explicitly supplied. Passwords are
read with getpass and stay in memory. All changing requests pass _mutate().
"""

import argparse
import getpass
import hashlib
import io
import json
import os
import pathlib
import re
import secrets
import ssl
import sys
import tarfile
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

SITE = '/www/star40.ru'
ACCOUNT = '/var/www/u3596090/data'
PANEL = 'https://server193.hosting.reg.ru:1500'
MARKER = '.star40-owned-stage.json'
STAGE_PATTERN = re.compile(r'/star40-stage-[0-9a-f]{32}\Z')
BACKUP_PATTERN = re.compile(r'/star40-backup-[0-9a-f]{32}\Z')
# Observed ISPmanager classifications: PDFs are "pdf", .tgz archives are "gzip".
REGULAR_TYPES = {'file', 'image', 'archive', 'pdf', 'gzip'}
ALLOWED_EXTENSIONS = ('.html', '.js', '.css', '.png', '.svg', '.webp', '.jpg',
                      '.jpeg', '.woff2', '.pdf', '.doc', '.docx', '.xml', '.txt', '.zip')


class SafetyError(RuntimeError):
    pass


def require(condition, message):
    if not condition:
        raise SafetyError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def remote_path(value):
    """Reject aliases, traversal, encoded paths and multi-selection separators."""
    require(isinstance(value, str) and value.startswith('/'), 'Absolute path required')
    require(not any(c in value for c in '\\%\x00\r\n\t;|?#'), 'Unsafe path')
    require(value == '/' or all(p and p not in ('.', '..') for p in value[1:].split('/')),
            'Non-canonical path')
    return value


def filename(value):
    require(isinstance(value, str) and re.fullmatch(r'[\w. -]+', value) is not None
            and value not in ('.', '..'), 'Unsafe filename')
    return value


def child(parent, name):
    return remote_path(parent.rstrip('/') + '/' + filename(name))


def is_public(path):
    path = remote_path(path)
    return any(path == root or path.startswith(root + '/')
               for root in (SITE, ACCOUNT + SITE))


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise SafetyError('HTTP redirect refused')


def _poll_until(check):
    for delay in (0, 1, 2, 3, 4):
        if delay:
            time.sleep(delay)
        if check():
            return True
    return False


class PanelTransport:
    """Transport has no command-line function selector or TLS bypass option."""

    def __init__(self, token):
        self._token = token
        self._opener = urllib.request.build_opener(
            urllib.request.HTTPSHandler(context=ssl.create_default_context()), NoRedirect())

    def _post(self, url, data, headers=None):
        request = urllib.request.Request(url, data=data, headers=headers or {})
        with self._opener.open(request, timeout=120) as response:
            return response.read()

    @classmethod
    def login(cls, ci_env=False):
        client = cls(None)
        if ci_env:
            require(os.environ.get('GITHUB_ACTIONS') == 'true',
                    'CI environment auth is only permitted inside GitHub Actions')
            password = os.environ.get('REGRU_PASSWORD', '')
            require(bool(password), 'REGRU_PASSWORD environment secret is missing or empty')
        else:
            require(sys.stdin.isatty(), 'Hidden password input requires an interactive console')
            password = getpass.getpass('Reg.ru password (hidden): ')
        try:
            data = urllib.parse.urlencode({'func': 'auth', 'username': 'u3596090',
                                           'password': password, 'out': 'xml'}).encode()
            document = ET.fromstring(client._post(PANEL + '/ispmgr', data))
        finally:
            password = None
        auth = document.find('auth')
        require(auth is not None and auth.get('id'), 'Authentication failed')
        client._token = auth.get('id')
        return client

    def send(self, func, params, data=None):
        fields = {'func': func, 'auth': self._token, **params}
        if data is not None:
            name = fields.pop('filename')
            boundary = 'star40-' + secrets.token_hex(16)
            pieces = [f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"'
                      f'\r\n\r\n{value}\r\n'.encode() for key, value in fields.items()]
            pieces.append(f'--{boundary}\r\nContent-Disposition: form-data; '
                          f'name="filename"; filename="{name}"\r\n'
                          'Content-Type: application/octet-stream\r\n\r\n'.encode() + data + b'\r\n')
            pieces.append(f'--{boundary}--\r\n'.encode())
            response = self._post(PANEL + '/mancgi/upload', b''.join(pieces),
                                  {'Content-Type': 'multipart/form-data; boundary=' + boundary})
        else:
            response = self._post(PANEL + '/ispmgr', urllib.parse.urlencode(fields).encode())
        if func == 'file.download':
            # ISPmanager may label errors as JSON while sending plain text.
            require(not response.startswith(b'Failed to '), 'File download failed')
            return response
        try:
            document = ET.fromstring(response)
        except ET.ParseError:
            raise SafetyError('Unexpected panel response') from None
        error = document.find('error')
        require(error is None, 'Panel rejected operation')
        return document


class Deployer:
    def __init__(self, transport, state_directory, progress=None):
        self._transport = transport
        self._progress = progress or (lambda message: None)
        self._inventory_count = 0
        self.state_directory = pathlib.Path(state_directory).resolve()
        repository = pathlib.Path(__file__).resolve().parent.parent
        require(not self.state_directory.is_relative_to(repository), 'State must stay outside Git')
        self._stage = None
        self._stage_created = False
        self._marker = None
        self._owned_files = {}
        self._pending_upload = None
        self._probe_destination = None
        self._backup_directory = None
        self._backup = None
        self._plan = {}
        self._planned_dirs = set()
        self._restoring_target = None
        self._cleaning = False

    def request(self, func, **params):
        """Only two known read actions. out=devel never makes an action safe."""
        require(func in ('file', 'file.download'), 'Arbitrary API calls are disabled')
        expected = {'plid'} if func == 'file' else {'plid', 'elid'}
        require(set(params) == expected, 'Unexpected read parameters')
        remote_path(params['plid'])
        if 'elid' in params:
            filename(params['elid'])
        if func == 'file':
            params['out'] = 'xml'
        return self._transport.send(func, params)

    def listing(self, path):
        document = self.request('file', plid=remote_path(path))
        entries = {filename(e.findtext('name')): e.findtext('type')
                   for e in document.findall('elem')}
        require(len(entries) == len(document.findall('elem')), 'Duplicate directory entries')
        return entries

    def download(self, path, name):
        return self.request('file.download', plid=remote_path(path), elid=filename(name))

    def _real_directory(self, path):
        """Reject symlink aliases in every parent, including the staging root."""
        current = '/'
        for part in remote_path(path).split('/')[1:]:
            if part:
                require(self.listing(current).get(part) == 'dir', 'Not a regular directory')
                current = child(current, part)

    def _stage_identity(self):
        require(self._stage_created and self._stage is not None
                and STAGE_PATTERN.fullmatch(self._stage), 'No owned stage')
        self._real_directory(self._stage)
        require(self.listing(self._stage).get(MARKER) == 'file', 'Missing ownership marker')
        require(self.download(self._stage, MARKER) == self._marker, 'Ownership marker changed')

    def _backup_valid(self):
        require(self._backup is not None, 'Verified backup required before live writes')
        archive = self.state_directory / 'before-release.tgz'
        require(archive.is_file() and digest(archive.read_bytes()) == self._backup['archiveSha256'],
                'Verified backup missing or changed')

    def _mutate(self, func, params, data=None):
        """Single firewall for every changing call, including metadata requests."""
        require('out' not in params and 'sok' not in params, 'Raw API modifiers forbidden')
        parent = remote_path(params['plid'])
        if func == 'file.delete':
            target = child(parent, params['elid'])
            require(not is_public(parent) and not is_public(target), 'Public deletion forbidden')
            require(self._cleaning and self._stage_created and self._stage is not None,
                    'Deletion only during owned cleanup')
            if target == self._stage:
                require(parent == '/' and STAGE_PATTERN.fullmatch(target), 'Invalid cleanup root')
                self._real_directory(target)
                require(self.listing(target) == {}, 'Cleanup root is not empty')
            else:
                require(parent == self._stage, 'Deletion outside owned stage forbidden')
                self._stage_identity()
                name = filename(params['elid'])
                expected = self._marker if name == MARKER else self._owned_files.get(name)
                require(expected is not None, 'Untracked cleanup file')
                require(self.listing(parent).get(name) in REGULAR_TYPES, 'Cleanup links/directories forbidden')
                actual = self.download(parent, name)
                require(actual == expected if name == MARKER else digest(actual) == expected,
                        'Cleanup file changed')
        elif func == 'file.new':
            target = child(parent, params['name'])
            if parent == '/':
                require(params['filetype'] == '1'
                        and target in (self._stage, self._backup_directory)
                        and (STAGE_PATTERN.fullmatch(target) or BACKUP_PATTERN.fullmatch(target)),
                        'Only new non-public tool directories may be created')
                require(params['name'] not in self.listing('/'), 'Directory already exists')
            else:
                require(is_public(parent) and is_public(target)
                        and target.startswith(SITE + '/')
                        and params.get('filetype') == '1'
                        and not params['name'].startswith('.'),
                        'Only planned non-dot site subdirectories may be created')
                self._backup_valid()
                require(target in self._planned_dirs, 'Unplanned public directory')
                self._real_directory(parent)
                require(params['name'] not in self.listing(parent), 'Directory already exists')
        elif func == 'file.upload':
            require(self._stage_created and parent == self._stage and STAGE_PATTERN.fullmatch(parent),
                    'Upload only to owned stage')
            self._real_directory(parent)
            name = filename(params['filename'])
            require(name not in self.listing(parent), 'Stage file already exists')
            if name == MARKER:
                require(data == self._marker, 'Invalid marker')
            else:
                self._stage_identity()
                require(self._pending_upload == (name, digest(data)), 'Untracked upload')
        elif func == 'file.copyto':
            destination = remote_path(bytes.fromhex(params['dirlist']).decode())
            self._real_directory(parent)
            self._real_directory(destination)
            if parent == '/www' and params['elid'] == 'star40.ru':
                require(destination == self._backup_directory
                        and BACKUP_PATTERN.fullmatch(destination)
                        and params.get('choose_method') == 'copy'
                        and params.get('choose_folder') == 'existing_folder'
                        and params.get('task_files') == 'not_overwrite',
                        'Live files may only be copied to a new backup, never moved')
                require(self.listing(destination) == {}, 'Backup directory is not empty')
            elif self._probe_destination is not None and destination == self._probe_destination._stage:
                # Exercise overwrite/move only between two independently owned non-public stages.
                other = self._probe_destination
                self._stage_identity()
                other._stage_identity()
                require(parent == self._stage and not is_public(destination), 'Unsafe probe source/destination')
                require(params['elid'] == 'transfer-probe.bin'
                        and params.get('choose_method') == 'move'
                        and params.get('choose_folder') == 'existing_folder'
                        and params.get('task_files') == 'overwrite', 'Unsafe probe operation')
                for owner in (self, other):
                    require(owner.listing(owner._stage).get(params['elid']) in REGULAR_TYPES
                            and digest(owner.download(owner._stage, params['elid']))
                            == owner._owned_files.get(params['elid']), 'Probe ownership/content changed')
            else:
                self._stage_identity()
                require(parent == self._stage, 'Live writes must originate from owned stage')
                target = child(destination, params['elid'])
                require(target in self._plan and self._plan[target]['staged'] == params['elid'],
                        'Unplanned live write')
                require(params.get('choose_method') == 'move'
                        and params.get('choose_folder') == 'existing_folder'
                        and params.get('task_files') == 'overwrite', 'Invalid publication operation')
                self._backup_valid()
                require(self.listing(parent).get(params['elid']) in REGULAR_TYPES,
                        'Staged publication source is a link or directory')
                require(digest(self.download(parent, params['elid'])) == self._plan[target]['sha256'],
                        'Staged content changed')
                old_hash = self._backup['files'].get(target[len(SITE) + 1:])
                existing = self.listing(destination).get(params['elid'])
                require(existing is None or existing in REGULAR_TYPES, 'Live target is a directory or link')
                actual_live_hash = digest(self.download(destination, params['elid'])) if existing is not None else None
                restoring = (
                    self._restoring_target is not None
                    and self._restoring_target == (target, actual_live_hash, self._plan[target]['sha256'])
                )
                require(restoring or (existing is None and old_hash is None) or
                        (existing is not None and actual_live_hash == old_hash),
                        'Live target changed since backup')
        elif func == 'file.pack':
            require(parent == self._backup_directory and BACKUP_PATTERN.fullmatch(parent)
                    and params == {'plid': parent, 'elid': 'star40.ru', 'filetype': 'tgz',
                                   'arcname': 'before-release', 'remove_files': 'off'}, 'Unsafe archive operation')
            self._real_directory(parent)
            require('before-release.tgz' not in self.listing(parent), 'Backup archive already exists')
        elif func == 'file.unixattr':
            target = child(parent, params['elid'])
            require(params['dname'] == params['elid'], 'Renaming through permission changes forbidden')
            directory = target in (self._stage, self._backup_directory)
            require(directory or (self._backup_directory is not None
                    and target == child(self._backup_directory, 'before-release.tgz')),
                    'Permissions only for tool-created backup/stage')
            require(params['mode'] == ('700' if directory else '600'), 'Unsafe tool file permissions')
            self._real_directory(parent)
            kind = self.listing(parent).get(params['elid'])
            require(kind == 'dir' if directory else kind in REGULAR_TYPES,
                    f'Permission target has unsupported type: {target} ({kind})')
        else:
            raise SafetyError('Changing API action is not allowed')
        return self._transport.send(func, {**params, 'sok': 'ok', 'out': 'xml'}, data)

    def create_stage(self):
        require(self._stage is None, 'Stage already created')
        self._stage = '/star40-stage-' + secrets.token_hex(16)
        self._marker = json.dumps({'stage': self._stage, 'nonce': secrets.token_hex(32)}).encode()
        self._mutate('file.new', {'plid': '/', 'name': self._stage[1:], 'filetype': '1'})
        self._stage_created = True
        self._mode('/', self._stage[1:], '700')
        self._upload(MARKER, self._marker)
        return self._stage

    def _upload(self, name, content):
        self._pending_upload = (name, digest(content))
        try:
            self._mutate('file.upload', {'plid': self._stage, 'filename': name,
                                        'type': 'data', 'mgrname': 'ispmgr'}, content)
            require(self.download(self._stage, name) == content, 'Binary upload verification failed')
            if name != MARKER:
                self._owned_files[name] = digest(content)
        finally:
            self._pending_upload = None

    def _mode(self, parent, name, mode):
        keys = ('pur', 'puw', 'pux', 'pgr', 'pgw', 'pgx', 'por', 'pow', 'pox')
        bits = {key: 'on' if int(mode, 8) & bit else 'off'
                for key, bit in zip(keys, (256, 128, 64, 32, 16, 8, 4, 2, 1))}
        self._mutate('file.unixattr', {'plid': parent, 'elid': name, 'dname': name,
                                      'mode': mode, 'uid': 'u3596090', 'gid': 'u3596090', **bits})

    def probe(self):
        """Verify binary upload, read, overwrite and move strictly outside the site."""
        self._stage_identity()
        data = b'star40\x00\xff\r\n\n' + secrets.token_bytes(32)
        self._upload('transfer-probe.bin', data)
        other = Deployer(self._transport, self.state_directory / 'probe')
        other.create_stage()
        other._upload('transfer-probe.bin', b'previous test content\r\n')
        self._probe_destination = other
        try:
            doc = self._mutate('file.copyto', {'plid': self._stage, 'elid': 'transfer-probe.bin',
                                               'dirlist': other._stage.encode().hex(),
                                               'choose_method': 'move', 'choose_folder': 'existing_folder',
                                               'task_files': 'overwrite', 'goto': 'off'})
            if not _poll_until(lambda: 'transfer-probe.bin' not in self.listing(self._stage)):
                target_matched = other.download(other._stage, 'transfer-probe.bin') == data
                tags = [elem.tag for elem in doc]
                raise SafetyError(f'Probe move did not remove source (target_matched={target_matched}, tags={tags})')
            require(other.download(other._stage, 'transfer-probe.bin') == data, 'Probe overwrite failed')
            del self._owned_files['transfer-probe.bin']
            other._owned_files['transfer-probe.bin'] = digest(data)
            other.cleanup()
        finally:
            self._probe_destination = None

    def _inventory(self, path, prefix=''):
        result = {}
        self._real_directory(path)
        for name, kind in self.listing(path).items():
            key = prefix + name
            if kind == 'dir':
                result.update(self._inventory(child(path, name), key + '/'))
            else:
                require(kind in REGULAR_TYPES,
                        f'Backup source has unsupported entry: {child(path, name)} ({kind})')
                result[key] = digest(self.download(path, name))
                self._inventory_count += 1
                if self._inventory_count % 50 == 0:
                    self._progress(f'Inventory: {self._inventory_count} files read and hashed')
        return result

    def backup(self):
        require(self._backup is None, 'Backup already verified')
        self._progress('Reading complete live inventory before backup')
        self._inventory_count = 0
        files = self._inventory(SITE)
        require('index.html' in files and '.htaccess' in files, 'Backup source is incomplete')
        self._backup_directory = '/star40-backup-' + secrets.token_hex(16)
        self._mutate('file.new', {'plid': '/', 'name': self._backup_directory[1:], 'filetype': '1'})
        self._mode('/', self._backup_directory[1:], '700')
        self._mutate('file.copyto', {'plid': '/www', 'elid': 'star40.ru',
                                    'dirlist': self._backup_directory.encode().hex(),
                                    'choose_method': 'copy', 'choose_folder': 'existing_folder',
                                    'task_files': 'not_overwrite', 'goto': 'off'})
        self._mutate('file.pack', {'plid': self._backup_directory, 'elid': 'star40.ru',
                                  'filetype': 'tgz', 'arcname': 'before-release', 'remove_files': 'off'})
        self._mode(self._backup_directory, 'before-release.tgz', '600')
        archive = self.download(self._backup_directory, 'before-release.tgz')
        verified = {}
        with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as tar:
            for member in tar:
                name = member.name.removeprefix('./')
                remote_path('/' + name)
                require(name == 'star40.ru' or name.startswith('star40.ru/'), 'Unexpected archive root')
                require(member.isdir() or member.isfile(), 'Links/special files in backup archive')
                if member.isfile():
                    relative = name[len('star40.ru/'):]
                    require(relative not in verified, 'Duplicate backup archive member')
                    content = tar.extractfile(member).read()
                    require(len(content) == member.size, 'Truncated backup file')
                    verified[relative] = digest(content)
        require(verified == files, 'Backup archive does not match the complete live inventory')
        self.state_directory.mkdir(parents=True, exist_ok=True)
        (self.state_directory / 'before-release.tgz').write_bytes(archive)
        self._backup = {'directory': self._backup_directory, 'archiveSha256': digest(archive), 'files': files}
        (self.state_directory / 'backup.json').write_text(json.dumps(self._backup, indent=2), encoding='utf-8')
        self._backup_valid()
        return self._backup

    def _ensure_planned_dir(self, target_dir):
        """Create any missing planned subdirectories along target_dir inside SITE."""
        if target_dir == SITE:
            self._real_directory(SITE)
            return
        require(target_dir.startswith(SITE + '/') and target_dir in self._planned_dirs,
                'Unplanned directory path')
        parts = target_dir[len(SITE) + 1:].split('/')
        current = SITE
        self._real_directory(current)
        for part in parts:
            require(bool(part) and not part.startswith('.'), 'Dot directory forbidden')
            nxt = child(current, part)
            entries = self.listing(current)
            existing = entries.get(part)
            if existing is None:
                self._mutate('file.new', {'plid': current, 'name': part, 'filetype': '1'})
                self._real_directory(nxt)
            else:
                require(existing == 'dir', 'Planned directory conflicts with file or link')
            current = nxt

    def publish(self, dist, paths):
        dist = pathlib.Path(dist).resolve()
        require(self._stage is not None, 'Create stage first')
        self._backup_valid()  # Even a new asset cannot be uploaded to the live tree before backup.
        require(paths and len(set(paths)) == len(paths), 'Explicit unique publication files required')
        prepared = []
        for path in paths:
            target = remote_path(SITE + '/' + path)
            raw_local = dist / path
            require(not raw_local.is_symlink(), 'Symlink source file refused')
            local = raw_local.resolve()
            require(local.is_relative_to(dist) and local.is_file(), 'File must come from dist')
            require(is_allowed_dist_path(path, local), 'Source, secret or unsupported file refused')
            name = filename(local.name)
            content = local.read_bytes()
            if path == '.htaccess':
                validate_htaccess_bytes(content)
            self._plan[target] = {'staged': name, 'sha256': digest(content)}
            parent_posix = pathlib.PurePosixPath(target).parent
            while str(parent_posix) != SITE:
                self._planned_dirs.add(str(parent_posix))
                parent_posix = parent_posix.parent
            prepared.append((path, target, name, content))

        # Strict 4-phase order: non-HTML assets -> nested/404 HTML -> root index.html -> root .htaccess.
        def _phase_key(item):
            rel = item[0]
            if rel == '.htaccess':
                return (3, rel)
            if rel == 'index.html':
                return (2, rel)
            if rel.endswith('.html'):
                return (1, rel)
            return (0, rel)

        for path, target, name, content in sorted(prepared, key=_phase_key):
            parent_dir = str(pathlib.PurePosixPath(target).parent)
            self._ensure_planned_dir(parent_dir)
            if path.endswith('.html'):
                for resource in re.findall(r'(?:src|href)="(/assets/[^"?#]+)"', content.decode('utf-8')):
                    expected = (dist / resource[1:]).read_bytes()
                    require(public_download(resource) == expected, 'HTML resource not yet available')
            previous_htaccess = None
            if path == '.htaccess':
                previous_htaccess = self.download(SITE, '.htaccess')
                require(digest(previous_htaccess) == self._backup['files'].get('.htaccess'),
                        'Live .htaccess changed since backup')
            # Upload and move one file at a time so same-name files across directories (e.g. */index.html)
            # never collide in the flat non-recursive staging root.
            self._upload(name, content)
            self._mutate('file.copyto', {'plid': self._stage, 'elid': name,
                                        'dirlist': parent_dir.encode().hex(),
                                        'choose_method': 'move', 'choose_folder': 'existing_folder',
                                        'task_files': 'overwrite', 'goto': 'off'})
            if not _poll_until(lambda: name not in self.listing(self._stage)):
                raise SafetyError('Stage move did not remove source file')
            del self._owned_files[name]
            require(_poll_until(lambda: self.download(parent_dir, name) == content),
                    'Live binary verification failed')
            if path == '.htaccess':
                index_local = dist / 'index.html'
                expected_index = index_local.read_bytes() if index_local.is_file() else None

                def _site_healthy_after_htaccess():
                    try:
                        if expected_index is not None:
                            return verify_public_bytes('index.html', expected_index)
                        return bool(public_download('/'))
                    except Exception:
                        return False

                if not _poll_until(_site_healthy_after_htaccess):
                    prev_hash = digest(previous_htaccess)
                    self._plan[target] = {'staged': name, 'sha256': prev_hash}
                    self._restoring_target = (target, digest(content), prev_hash)
                    try:
                        self._upload(name, previous_htaccess)
                        self._mutate('file.copyto', {'plid': self._stage, 'elid': name,
                                                    'dirlist': parent_dir.encode().hex(),
                                                    'choose_method': 'move', 'choose_folder': 'existing_folder',
                                                    'task_files': 'overwrite', 'goto': 'off'})
                        if _poll_until(lambda: name not in self.listing(self._stage)):
                            self._owned_files.pop(name, None)
                        _poll_until(lambda: self.download(parent_dir, name) == previous_htaccess)
                    finally:
                        self._restoring_target = None
                    raise SafetyError('Live HTTPS check failed after .htaccess update; previous .htaccess restored')
            else:
                require(_poll_until(lambda: verify_public_bytes(path, content)),
                        'Public binary verification failed')

    def cleanup(self):
        self._stage_identity()
        entries = self.listing(self._stage)
        require(set(entries) == {*self._owned_files, MARKER}
                and all(kind in REGULAR_TYPES for kind in entries.values()),
                'Unknown files, directories or links in stage')
        for name, expected_hash in self._owned_files.items():
            require(digest(self.download(self._stage, name)) == expected_hash, 'Stage content changed')
        self._cleaning = True
        try:
            for name in list(self._owned_files):
                self._mutate('file.delete', {'plid': self._stage, 'elid': name})
                del self._owned_files[name]
            self._mutate('file.delete', {'plid': self._stage, 'elid': MARKER})
            self._mutate('file.delete', {'plid': '/', 'elid': self._stage[1:]})
            self._stage = None
            self._stage_created = False
        finally:
            self._cleaning = False


def public_download(path):
    remote_path(path)
    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ssl.create_default_context()), NoRedirect())
    with opener.open('https://star40.ru' + urllib.parse.quote(path), timeout=60) as response:
        return response.read()


def validate_htaccess_bytes(content):
    """Ensure root .htaccess is non-empty UTF-8 LF text with RewriteEngine On."""
    require(isinstance(content, (bytes, bytearray)) and 0 < len(content) <= 65536, 'Invalid .htaccess size')
    require(b'\x00' not in content and b'\r' not in content, '.htaccess must use LF line endings only')
    try:
        text = bytes(content).decode('utf-8')
    except UnicodeDecodeError:
        raise SafetyError('.htaccess must be valid UTF-8') from None
    require('RewriteEngine On' in text, '.htaccess must contain RewriteEngine On')
    return bytes(content)


def is_allowed_dist_path(rel, local):
    """Allow exact root .htaccess (checked separately) or non-dot paths with whitelisted extensions."""
    if local.is_symlink():
        return False
    if rel == '.htaccess':
        return local.is_file()
    parts = pathlib.PurePosixPath(rel).parts
    return bool(parts) and not any(part.startswith('.') for part in parts) and local.suffix.lower() in ALLOWED_EXTENSIONS


def public_candidate_urls(rel):
    """Return allowed read-only HTTPS candidate URLs for verifying a published dist file."""
    if rel == 'index.html':
        return ['/index.html', '/']
    if rel.endswith('/index.html'):
        clean = '/' + rel[:-len('/index.html')]
        return ['/' + rel, clean]
    return ['/' + rel]


def verify_public_bytes(rel, expected):
    """Verify exact published bytes via NoRedirect HTTPS, allowing clean canonical index.html rewrites."""
    candidates = public_candidate_urls(rel)
    for index, url in enumerate(candidates):
        try:
            return public_download(url) == expected
        except SafetyError as error:
            if 'HTTP redirect refused' in str(error) and index + 1 < len(candidates):
                continue
            raise
    return False


def _probe_http_status(url):
    """Perform a single HTTPS GET without following redirects and return (status, location)."""
    class CaptureRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None

    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ssl.create_default_context()), CaptureRedirect())
    try:
        with opener.open(url, timeout=30) as response:
            return response.status, response.headers.get('Location', '')
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get('Location', '')


def live_htaccess_rules_active():
    """Verify live canonical 301 redirects and real HTTP 404 from public/.htaccess."""
    checks = [
        ('https://www.star40.ru/', 301, 'https://star40.ru/'),
        ('https://star40.ru/index.html', 301, 'https://star40.ru/'),
        ('https://star40.ru/about/', 301, 'https://star40.ru/about'),
        ('https://star40.ru/__star40_404_probe__', 404, None),
    ]
    for url, expected_status, expected_location in checks:
        status, location = _probe_http_status(url)
        if status != expected_status:
            return False
        if expected_location is not None and location != expected_location:
            return False
    return True


def plan_auto_diff(dist, backup_files):
    """Select only new or changed allowed dist files compared to the verified server backup."""
    dist_path = pathlib.Path(dist).resolve()
    require(dist_path.is_dir(), 'Dist directory does not exist')
    targets = []
    for local in sorted((p for p in dist_path.rglob('*') if p.is_file()),
                        key=lambda p: p.relative_to(dist_path).as_posix()):
        rel = local.relative_to(dist_path).as_posix()
        if not is_allowed_dist_path(rel, local):
            continue
        content = local.read_bytes()
        if rel == '.htaccess':
            validate_htaccess_bytes(content)
        if backup_files.get(rel) != digest(content):
            targets.append(rel)
    return targets


def live_site_matches(dist):
    """Check via read-only public HTTPS whether HTML routes, entry assets, SEO files, .htaccess rules and docs match dist."""
    dist_path = pathlib.Path(dist).resolve()
    index_path = dist_path / 'index.html'
    if not index_path.is_file():
        return False
    try:
        candidates = ['index.html']
        for seo_file in ('sitemap.xml', 'robots.txt'):
            if (dist_path / seo_file).is_file():
                candidates.append(seo_file)
        for html_file in sorted((p for p in dist_path.rglob('*.html') if p.is_file()),
                                key=lambda p: p.relative_to(dist_path).as_posix()):
            rel = html_file.relative_to(dist_path).as_posix()
            if not any(part.startswith('.') for part in pathlib.PurePosixPath(rel).parts):
                if rel not in candidates:
                    candidates.append(rel)
                for asset in re.findall(r'(?:src|href)="(/assets/[^"?#]+)"', html_file.read_text(encoding='utf-8')):
                    asset_rel = asset[1:]
                    if asset_rel not in candidates:
                        candidates.append(asset_rel)
        docs_dir = dist_path / 'docs'
        if docs_dir.is_dir():
            for doc in sorted((p for p in docs_dir.rglob('*') if p.is_file()),
                              key=lambda p: p.relative_to(dist_path).as_posix()):
                if not doc.name.startswith('.') and doc.suffix.lower() in ALLOWED_EXTENSIONS:
                    candidates.append(doc.relative_to(dist_path).as_posix())
        for rel in candidates:
            local = dist_path / rel
            if not local.is_file() or not verify_public_bytes(rel, local.read_bytes()):
                return False
        if (dist_path / '.htaccess').is_file() and not live_htaccess_rules_active():
            return False
        return True
    except Exception:
        return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--publish', action='store_true', help='Perform an explicitly authorized release')
    parser.add_argument('--dist', default='dist')
    parser.add_argument('--file', action='append', default=[], help='Exact relative dist file; repeat as needed')
    parser.add_argument('--auto-diff', action='store_true',
                        help='Compute changed/new dist files against the verified server backup')
    parser.add_argument('--ci-env', action='store_true',
                        help='Read REGRU_PASSWORD from environment inside GitHub Actions only')
    parser.add_argument('--skip-if-live-matches', action='store_true',
                        help='Exit 0 without panel login when public HTTPS bytes already match dist')
    parser.add_argument('--state-dir', required=True, help='New local backup directory outside Git')
    args = parser.parse_args()
    require(args.publish, 'No action: --publish was not supplied')
    require(bool(args.file) != bool(args.auto_diff), 'Provide either explicit --file list or --auto-diff')
    require(not pathlib.Path(args.state_dir).exists(), 'Use a new local release directory')
    if args.skip_if_live_matches and live_site_matches(args.dist):
        print('Live site already matches dist; skipping backup and publication.', flush=True)
        return
    deployer = Deployer(PanelTransport.login(ci_env=args.ci_env), args.state_dir,
                        progress=lambda message: print(message, flush=True))
    deployer.create_stage()
    print('Owned temporary stage:', deployer._stage, flush=True)
    deployer.probe()
    print('Non-public upload/read/overwrite/move probe verified', flush=True)
    backup = deployer.backup()
    print('Verified backup:', ACCOUNT + backup['directory'] + '/before-release.tgz', flush=True)
    print('Backup archive SHA-256:', backup['archiveSha256'], flush=True)
    print('Backup files count:', len(backup['files']), flush=True)
    print('Previous index.html SHA-256:', backup['files'].get('index.html', 'missing'), flush=True)
    print('Server .htaccess SHA-256:', backup['files'].get('.htaccess', 'missing'), flush=True)
    targets = plan_auto_diff(args.dist, backup['files']) if args.auto_diff else args.file
    if not targets:
        print('No changed files to publish after backup verification.', flush=True)
        deployer.cleanup()
        return
    print('Publishing files:', ', '.join(targets), flush=True)
    deployer.publish(args.dist, targets)
    deployer.cleanup()
    print('Publication bytes verified; perform the requested browser checks separately.', flush=True)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # Never print request bodies, auth tokens or raw server error documents.
        print('Deployment stopped:', str(error) if isinstance(error, SafetyError) else type(error).__name__, flush=True)
        raise SystemExit(1)
