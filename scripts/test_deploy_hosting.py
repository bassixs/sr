"""Safety regression tests. In-memory server only; no network or credentials."""

import io
import os
import pathlib
import tarfile
import tempfile
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

from deploy_hosting import (
    ACCOUNT,
    Deployer,
    MARKER,
    SITE,
    PanelTransport,
    SafetyError,
    child,
    digest,
    live_site_matches,
    main,
    plan_auto_diff,
)


class FakePanel:
    def __init__(self):
        self.directories = {'/', '/www', SITE, SITE + '/assets'}
        self.files = {SITE + '/index.html': b'old index', SITE + '/.htaccess': b'old rules',
                      SITE + '/assets/old.js': b'old JS', SITE + '/assets/style.css': b'old CSS',
                      SITE + '/document.pdf': b'%PDF-1.7\r\n\x00\xff\n'}
        self.links = set()
        self.calls = []
        self.archive_mode = 'ok'
        self.before_delete = None

    def send(self, func, params, data=None):
        self.calls.append((func, dict(params)))
        parent = params['plid']
        name = params.get('elid')
        if func == 'file':
            document = ET.Element('doc')
            for path in sorted(self.directories | self.files.keys() | self.links):
                if path != '/' and str(pathlib.PurePosixPath(path).parent) == parent:
                    element = ET.SubElement(document, 'elem')
                    ET.SubElement(element, 'name').text = pathlib.PurePosixPath(path).name
                    ET.SubElement(element, 'type').text = ('linkdir' if path in self.links else 'dir'
                        if path in self.directories else 'image' if path.endswith('.png')
                        else 'gzip' if path.endswith('.tgz') else 'pdf' if path.endswith('.pdf') else 'file')
            return document
        if func == 'file.download':
            return self.files[child(parent, name)]
        if func == 'file.new':
            self.directories.add(child(parent, params['name']))
        elif func == 'file.upload':
            self.files[child(parent, params['filename'])] = data
        elif func == 'file.copyto':
            destination = bytes.fromhex(params['dirlist']).decode()
            source, target = child(parent, name), child(destination, name)
            if source in self.directories:
                for directory in list(self.directories):
                    if directory == source or directory.startswith(source + '/'):
                        self.directories.add(target + directory[len(source):])
                for path, content in list(self.files.items()):
                    if path.startswith(source + '/'):
                        self.files[target + path[len(source):]] = content
            else:
                self.files[target] = self.files[source]
                if params.get('choose_method') == 'move':
                    del self.files[source]
        elif func == 'file.pack':
            buffer = io.BytesIO()
            with tarfile.open(fileobj=buffer, mode='w:gz') as tar:
                for path, content in self.files.items():
                    prefix = parent + '/star40.ru/'
                    if path.startswith(prefix):
                        if self.archive_mode == 'missing' and path.endswith('/.htaccess'):
                            continue
                        member = tarfile.TarInfo('star40.ru/' + path[len(prefix):])
                        member.size = len(content)
                        tar.addfile(member, io.BytesIO(content))
            self.files[child(parent, 'before-release.tgz')] = (
                b'truncated archive' if self.archive_mode == 'corrupt' else buffer.getvalue())
        elif func == 'file.delete':
            target = child(parent, name)
            if self.before_delete:
                self.before_delete(target)
            if target in self.directories:
                # Deliberately model the dangerous API's recursive deletion.
                self.directories = {p for p in self.directories
                                    if p != target and not p.startswith(target + '/')}
                self.files = {p: b for p, b in self.files.items() if not p.startswith(target + '/')}
            else:
                del self.files[target]
        elif func != 'file.unixattr':
            raise AssertionError('Unexpected fake action: ' + func)
        return ET.Element('doc')

    def changes(self):
        return [(f, p) for f, p in self.calls if f not in ('file', 'file.download')]

    def live_writes(self):
        return [(f, p) for f, p in self.changes()
                if f == 'file.copyto' and bytes.fromhex(p['dirlist']).decode().startswith(SITE)]


class DeploySafetyTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.backend = FakePanel()
        self.deployer = Deployer(self.backend, pathlib.Path(self.temporary.name) / 'backup')

    def stage(self):
        self.deployer.create_stage()
        return self.deployer._stage

    def assert_no_new_changes(self, callback):
        previous = len(self.backend.changes())
        with self.assertRaises(SafetyError):
            callback()
        self.assertEqual(len(self.backend.changes()), previous)

    def test_delete_cannot_be_disguised_as_metadata_read(self):
        self.assert_no_new_changes(lambda: self.deployer.request(
            'file.delete', plid=SITE, elid='index.html', out='devel'))
        self.assert_no_new_changes(lambda: self.deployer.request(
            'file.edit', plid=SITE, elid='index.html'))
        self.assert_no_new_changes(lambda: self.deployer.request(
            'file', plid=SITE, sok='ok', out='devel'))

    def test_cli_without_publish_never_authenticates(self):
        with patch('sys.argv', ['deploy_hosting.py', '--state-dir', self.temporary.name + '/new']), \
                patch('deploy_hosting.PanelTransport.login') as login:
            with self.assertRaises(SafetyError):
                main()
            login.assert_not_called()

    def test_public_deletion_always_denied_even_during_cleanup(self):
        self.stage()
        self.deployer._cleaning = True
        for parent, name in [(SITE, 'index.html'), (SITE + '/assets', 'old.js'),
                             (ACCOUNT + SITE, 'index.html'), ('/www', 'star40.ru')]:
            with self.subTest(parent=parent):
                self.assert_no_new_changes(lambda: self.deployer._mutate(
                    'file.delete', {'plid': parent, 'elid': name}))

    def test_traversal_encoded_paths_and_multi_selection_denied(self):
        self.stage()
        self.deployer._cleaning = True
        for parent, name in [(SITE + '/../star40.ru', 'index.html'),
                             ('/www/%73tar40.ru', 'index.html'),
                             ('/www\\star40.ru', 'index.html'),
                             (self.deployer._stage, '../index.html'),
                             (self.deployer._stage, 'probe;index.html'),
                             ('//www/star40.ru', 'index.html')]:
            with self.subTest(parent=parent, name=name):
                self.assert_no_new_changes(lambda: self.deployer._mutate(
                    'file.delete', {'plid': parent, 'elid': name}))

    def test_no_cleanup_of_preexisting_or_similar_named_directories(self):
        self.assert_no_new_changes(self.deployer.cleanup)
        self.stage()
        for path in ['/star40-stage-old', self.deployer._stage + '-copy', '/star40-backup-' + 'a' * 32]:
            with self.subTest(path=path):
                self.assert_no_new_changes(lambda: self.deployer._mutate(
                    'file.delete', {'plid': '/', 'elid': path[1:]}))

    def test_cleanup_refuses_unknown_files_directories_and_links_before_deleting_anything(self):
        stage = self.stage()
        self.deployer.probe()
        for kind in ('file', 'dir', 'link'):
            with self.subTest(kind=kind):
                target = stage + '/foreign'
                if kind == 'file':
                    self.backend.files[target] = b'foreign'
                elif kind == 'dir':
                    self.backend.directories.add(target)
                else:
                    self.backend.links.add(target)
                self.assert_no_new_changes(self.deployer.cleanup)
                self.backend.files.pop(target, None)
                self.backend.directories.discard(target)
                self.backend.links.discard(target)

    def test_changed_owned_file_or_marker_stops_cleanup(self):
        stage = self.stage()
        self.deployer._upload('transfer-probe.bin', b'owned test file')
        for name in ('transfer-probe.bin', MARKER):
            with self.subTest(name=name):
                original = self.backend.files[stage + '/' + name]
                self.backend.files[stage + '/' + name] = b'changed'
                self.assert_no_new_changes(self.deployer.cleanup)
                self.backend.files[stage + '/' + name] = original

    def test_failed_upload_never_claims_ownership_of_existing_or_uncertain_files(self):
        stage = self.stage()
        self.backend.files[stage + '/clash.bin'] = b'known'
        self.assert_no_new_changes(lambda: self.deployer._upload('clash.bin', b'known'))
        self.assertNotIn('clash.bin', self.deployer._owned_files)
        self.assert_no_new_changes(self.deployer.cleanup)
        del self.backend.files[stage + '/clash.bin']
        original_send = self.backend.send

        def lost_response(func, params, data=None):
            response = original_send(func, params, data)
            if func == 'file.upload':
                raise OSError('Connection lost after upload')
            return response

        with patch.object(self.backend, 'send', side_effect=lost_response):
            with self.assertRaises(OSError):
                self.deployer._upload('uncertain.bin', b'known')
        self.assertNotIn('uncertain.bin', self.deployer._owned_files)
        self.assert_no_new_changes(self.deployer.cleanup)

    def test_binary_transport_does_not_transform_file_bytes(self):
        client = PanelTransport('fake-token')
        binary = b'\x00\xff\r\n\n\x80'
        with patch.object(client, '_post', return_value=b'<doc/>') as post:
            client.send('file.upload', {'plid': '/star40-stage-' + 'a' * 32,
                                       'filename': 'probe.bin', 'out': 'xml'}, binary)
        self.assertIn(binary, post.call_args.args[1])
        self.assertEqual(post.call_args.args[0], 'https://server193.hosting.reg.ru:1500/mancgi/upload')

    def test_probe_exercises_overwrite_outside_site_and_cleans_its_destination(self):
        stage = self.stage()
        self.deployer.probe()
        copies = [p for f, p in self.backend.changes() if f == 'file.copyto']
        self.assertEqual(len(copies), 1)
        self.assertEqual(copies[0]['plid'], stage)
        self.assertTrue(bytes.fromhex(copies[0]['dirlist']).decode().startswith('/star40-stage-'))
        self.assertEqual(copies[0]['choose_method'], 'move')
        self.assertEqual(copies[0]['choose_folder'], 'existing_folder')
        self.assertEqual(copies[0]['task_files'], 'overwrite')
        self.assertEqual(self.backend.live_writes(), [])
        self.assertEqual(self.deployer.listing(stage), {MARKER: 'file'})

    def test_probe_cannot_redirect_overwrite_to_live_site(self):
        self.stage()
        other = Deployer(self.backend, pathlib.Path(self.temporary.name) / 'other')
        other._stage = SITE
        self.deployer._probe_destination = other
        self.assert_no_new_changes(lambda: self.deployer._mutate('file.copyto', {
            'plid': self.deployer._stage, 'elid': 'transfer-probe.bin', 'dirlist': SITE.encode().hex(),
            'choose_method': 'move', 'choose_folder': 'existing_folder', 'task_files': 'overwrite', 'goto': 'off'}))

    def test_stage_symlink_stops_cleanup(self):
        stage = self.stage()
        self.backend.links.add(stage)
        self.assert_no_new_changes(self.deployer.cleanup)

    def test_backup_directory_symlink_blocks_archive_and_permission_changes(self):
        self.stage()
        directory = '/star40-backup-' + 'c' * 32
        self.deployer._backup_directory = directory
        self.backend.directories.add(directory)
        self.backend.links.add(directory)
        self.assert_no_new_changes(lambda: self.deployer._mutate('file.pack', {
            'plid': directory, 'elid': 'star40.ru', 'filetype': 'tgz',
            'arcname': 'before-release', 'remove_files': 'off'}))
        self.assert_no_new_changes(lambda: self.deployer._mode('/', directory[1:], '700'))

    def test_cleanup_rechecks_empty_directory_before_recursive_api(self):
        stage = self.stage()

        def insert_unknown_when_marker_is_deleted(target):
            if target == stage + '/' + MARKER:
                self.backend.files[stage + '/arrived-late'] = b'keep me'

        self.backend.before_delete = insert_unknown_when_marker_is_deleted
        with self.assertRaises(SafetyError):
            self.deployer.cleanup()
        self.assertIn(stage + '/arrived-late', self.backend.files)
        self.assertNotIn(('file.delete', {'plid': '/', 'elid': stage[1:], 'sok': 'ok', 'out': 'xml'}),
                         self.backend.calls)

    def test_cleanup_only_removes_files_created_by_this_run(self):
        stage = self.stage()
        self.deployer.probe()
        self.deployer._upload('tracked.png', b'binary image\x00\r\n')
        old_live = {k: v for k, v in self.backend.files.items() if k.startswith(SITE + '/')}
        self.deployer.cleanup()
        self.assertNotIn(stage, self.backend.directories)
        self.assertEqual(self.backend.files, old_live)

    def test_publish_requires_backup_even_for_new_assets(self):
        self.stage()
        self.assert_no_new_changes(lambda: self.deployer.publish(self.temporary.name, ['new.js']))
        self.assertEqual(self.backend.live_writes(), [])

    def test_unverified_incomplete_or_corrupt_backup_never_unlocks_live_writes(self):
        self.stage()
        for mode in ('missing', 'corrupt'):
            with self.subTest(mode=mode):
                self.backend.archive_mode = mode
                with self.assertRaises((SafetyError, tarfile.ReadError)):
                    self.deployer.backup()
                self.assertIsNone(self.deployer._backup)
                self.assertEqual(self.backend.live_writes(), [])

    def test_backup_source_without_htaccess_is_refused(self):
        self.stage()
        del self.backend.files[SITE + '/.htaccess']
        self.assert_no_new_changes(self.deployer.backup)

    def test_backup_accepts_regular_pdf_classification_and_checks_binary_bytes(self):
        self.stage()
        backup = self.deployer.backup()
        self.assertEqual(backup['files']['document.pdf'], digest(self.backend.files[SITE + '/document.pdf']))
        with tarfile.open(self.deployer.state_directory / 'before-release.tgz', 'r:gz') as archive:
            self.assertEqual(archive.extractfile('star40.ru/document.pdf').read(),
                             self.backend.files[SITE + '/document.pdf'])
        self.assertEqual(self.backend.live_writes(), [])

    def test_backup_cannot_move_or_delete_live_files(self):
        self.stage()
        self.deployer._backup_directory = '/star40-backup-' + 'b' * 32
        self.backend.directories.add(self.deployer._backup_directory)
        self.assert_no_new_changes(lambda: self.deployer._mutate('file.copyto', {
            'plid': '/www', 'elid': 'star40.ru', 'dirlist': self.deployer._backup_directory.encode().hex(),
            'choose_method': 'move', 'choose_folder': 'existing_folder', 'task_files': 'not_overwrite', 'goto': 'off'}))

    def prepare_dist(self):
        dist = pathlib.Path(self.temporary.name) / 'dist'
        (dist / 'assets').mkdir(parents=True)
        (dist / 'assets/new.js').write_bytes(b'new JS\x00\r\n')
        (dist / 'assets/style.css').write_bytes(b'old CSS')
        (dist / 'index.html').write_bytes(
            b'<script src="/assets/new.js"></script><link href="/assets/style.css">')
        return dist

    def test_changed_backup_or_live_target_stops_publication(self):
        self.stage()
        self.deployer.backup()
        archive = self.deployer.state_directory / 'before-release.tgz'
        original = archive.read_bytes()
        archive.write_bytes(b'changed')
        self.assert_no_new_changes(lambda: self.deployer.publish(self.prepare_dist(), ['index.html']))
        archive.write_bytes(original)
        self.backend.files[SITE + '/index.html'] = b'foreign work'
        self.deployer._plan[SITE + '/index.html'] = {'staged': 'index.html', 'sha256': digest(b'new')}
        self.deployer._upload('index.html', b'new')
        self.assert_no_new_changes(lambda: self.deployer._mutate('file.copyto', {
            'plid': self.deployer._stage, 'elid': 'index.html', 'dirlist': SITE.encode().hex(),
            'choose_method': 'move', 'choose_folder': 'existing_folder', 'task_files': 'overwrite', 'goto': 'off'}))

    def test_simulated_release_orders_verified_backup_assets_then_html_and_preserves_old_assets(self):
        self.stage()
        self.deployer.probe()
        self.deployer.backup()
        archive_index = next(i for i, (f, _) in enumerate(self.backend.calls) if f == 'file.pack')
        dist = self.prepare_dist()
        with patch('deploy_hosting.public_download', side_effect=lambda p: self.backend.files[SITE + p]):
            self.deployer.publish(dist, ['index.html', 'assets/new.js'])
        writes = self.backend.live_writes()
        self.assertEqual([p['elid'] for _, p in writes], ['new.js', 'index.html'])
        self.assertTrue(all(i > archive_index for i, call in enumerate(self.backend.calls) if call in writes))
        self.assertIn(SITE + '/assets/old.js', self.backend.files)
        self.assertIn(SITE + '/.htaccess', self.backend.files)
        self.deployer.cleanup()
        self.assertIn(self.deployer._backup_directory + '/before-release.tgz', self.backend.files)
        self.assertFalse(any(f == 'file.delete' and p['plid'].startswith(SITE) for f, p in self.backend.calls))

    def test_unavailable_html_resources_block_index_switch(self):
        self.stage()
        self.deployer.backup()
        with patch('deploy_hosting.public_download', return_value=b'wrong resource'):
            with self.assertRaises(SafetyError):
                self.deployer.publish(self.prepare_dist(), ['index.html'])
        self.assertEqual(self.backend.live_writes(), [])

    def test_changing_experiments_are_not_permitted_in_site(self):
        self.stage()
        for func, params in [('file.upload', {'plid': SITE, 'filename': 'test.txt'}),
                             ('file.new', {'plid': SITE, 'name': 'test', 'filetype': '1'}),
                             ('file.unixattr', {'plid': SITE, 'elid': 'index.html', 'dname': 'test', 'mode': '600'}),
                             ('file.edit', {'plid': SITE, 'elid': 'index.html'}),
                             ('file.pack', {'plid': SITE, 'elid': 'index.html'})]:
            with self.subTest(func=func):
                self.assert_no_new_changes(lambda: self.deployer._mutate(func, params, b'test'))

    def test_ci_env_login_refused_outside_github_actions(self):
        with patch.dict(os.environ, {'GITHUB_ACTIONS': '', 'REGRU_PASSWORD': 'secret'}, clear=False):
            with self.assertRaises(SafetyError):
                PanelTransport.login(ci_env=True)
        with patch.dict(os.environ, {'GITHUB_ACTIONS': 'true', 'REGRU_PASSWORD': ''}, clear=False):
            with self.assertRaises(SafetyError):
                PanelTransport.login(ci_env=True)

    def test_ci_env_login_authenticates_inside_github_actions(self):
        with patch.dict(os.environ, {'GITHUB_ACTIONS': 'true', 'REGRU_PASSWORD': 'secret'}, clear=False), \
                patch.object(PanelTransport, '_post', return_value=b'<doc><auth id="tok"/></doc>') as post, \
                patch('getpass.getpass') as prompt:
            client = PanelTransport.login(ci_env=True)
        self.assertEqual(client._token, 'tok')
        prompt.assert_not_called()
        post.assert_called_once()

    def test_plan_auto_diff_selects_only_new_and_changed_allowed_files(self):
        dist = self.prepare_dist()
        (dist / '.htaccess').write_bytes(b'RewriteEngine On\n')
        (dist / '.env').write_bytes(b'SECRET=1')
        (dist / 'sub').mkdir()
        (dist / 'sub/.htaccess').write_bytes(b'RewriteEngine On\n')
        (dist / 'manifest.json').write_bytes(b'{}')
        (dist / 'docs').mkdir()
        (dist / 'docs/new.pdf').write_bytes(b'%PDF-1.7\n')
        backup_files = {
            '.htaccess': digest(b'old rules'),
            'assets/style.css': digest(b'old CSS'),
            'assets/new.js': digest(b'older JS'),
        }
        self.assertEqual(
            plan_auto_diff(dist, backup_files),
            ['.htaccess', 'assets/new.js', 'docs/new.pdf', 'index.html'],
        )
        # Matching .htaccess is omitted from diff.
        backup_files['.htaccess'] = digest(b'RewriteEngine On\n')
        self.assertEqual(
            plan_auto_diff(dist, backup_files),
            ['assets/new.js', 'docs/new.pdf', 'index.html'],
        )

    def test_skip_if_live_matches_never_authenticates(self):
        dist = self.prepare_dist()
        with patch('sys.argv', [
            'deploy_hosting.py', '--publish', '--ci-env', '--auto-diff',
            '--skip-if-live-matches', '--dist', str(dist),
            '--state-dir', self.temporary.name + '/new-state',
        ]), patch('deploy_hosting.live_site_matches', return_value=True), \
                patch('deploy_hosting.PanelTransport.login') as login:
            main()
        login.assert_not_called()

    def test_auto_diff_release_publishes_only_changes_in_safe_order(self):
        self.stage()
        self.deployer.probe()
        backup = self.deployer.backup()
        archive_index = next(i for i, (f, _) in enumerate(self.backend.calls) if f == 'file.pack')
        dist = self.prepare_dist()
        targets = plan_auto_diff(dist, backup['files'])
        self.assertEqual(targets, ['assets/new.js', 'index.html'])
        with patch('deploy_hosting.public_download', side_effect=lambda p: self.backend.files[SITE + p]):
            self.deployer.publish(dist, targets)
        writes = self.backend.live_writes()
        self.assertEqual([p['elid'] for _, p in writes], ['new.js', 'index.html'])
        self.assertTrue(all(i > archive_index for i, call in enumerate(self.backend.calls) if call in writes))
        self.assertIn(SITE + '/assets/old.js', self.backend.files)
        self.assertIn(SITE + '/.htaccess', self.backend.files)
        self.deployer.cleanup()
        self.assertFalse(any(f == 'file.delete' and p['plid'].startswith(SITE) for f, p in self.backend.calls))

    def test_probe_retries_until_async_move_removes_source(self):
        stage = self.stage()
        original_listing = self.deployer.listing
        checks = {'count': 0}

        def delayed_listing(path):
            entries = original_listing(path)
            if path == stage and checks['count'] == 0 and 'transfer-probe.bin' not in entries and any(
                f == 'file.copyto' and p['plid'] == stage for f, p in self.backend.calls
            ):
                checks['count'] += 1
                return {**entries, 'transfer-probe.bin': 'file'}
            return entries

        with patch.object(self.deployer, 'listing', side_effect=delayed_listing), \
                patch('deploy_hosting.time.sleep') as sleep_mock:
            self.deployer.probe()
        sleep_mock.assert_called_once_with(1)
        self.assertEqual(original_listing(stage), {MARKER: 'file'})

    def test_publish_ssg_subdirectories_same_name_index_files_safe_order(self):
        self.stage()
        self.deployer.probe()
        self.deployer.backup()
        dist = self.prepare_dist()
        (dist / 'about').mkdir()
        (dist / 'prices').mkdir()
        (dist / 'about/index.html').write_bytes(b'<h1>About</h1><script src="/assets/new.js"></script>')
        (dist / 'prices/index.html').write_bytes(b'<h1>Prices</h1><script src="/assets/new.js"></script>')
        (dist / '404.html').write_bytes(b'<h1>404</h1><script src="/assets/new.js"></script>')
        targets = plan_auto_diff(dist, self.deployer._backup['files'])
        self.assertIn('about/index.html', targets)
        self.assertIn('prices/index.html', targets)
        self.assertIn('404.html', targets)

        def fake_public(path):
            if path in ('/index.html', '/about/index.html', '/prices/index.html'):
                raise SafetyError('HTTP redirect refused')
            if path == '/':
                return self.backend.files[SITE + '/index.html']
            if path in ('/about', '/prices'):
                return self.backend.files[SITE + path + '/index.html']
            return self.backend.files[SITE + path]

        with patch('deploy_hosting.public_download', side_effect=fake_public):
            self.deployer.publish(dist, targets)

        writes = self.backend.live_writes()
        moved_targets = [
            bytes.fromhex(p['dirlist']).decode() + '/' + p['elid']
            for _, p in writes
        ]
        # Assets come first, nested/404 HTML second, root index.html strictly last.
        self.assertEqual(moved_targets[0], SITE + '/assets/new.js')
        self.assertEqual(moved_targets[-1], SITE + '/index.html')
        self.assertEqual(
            set(moved_targets[1:-1]),
            {SITE + '/404.html', SITE + '/about/index.html', SITE + '/prices/index.html'},
        )
        self.assertIn(SITE + '/about', self.backend.directories)
        self.assertIn(SITE + '/prices', self.backend.directories)
        self.assertEqual(self.backend.files[SITE + '/about/index.html'], (dist / 'about/index.html').read_bytes())
        self.assertEqual(self.backend.files[SITE + '/prices/index.html'], (dist / 'prices/index.html').read_bytes())
        self.deployer.cleanup()
        self.assertFalse(any(f == 'file.delete' and p['plid'].startswith(SITE) for f, p in self.backend.calls))

    def test_unplanned_or_dot_public_directories_and_files_always_denied(self):
        self.stage()
        self.deployer.backup()
        self.assert_no_new_changes(lambda: self.deployer._mutate(
            'file.new', {'plid': SITE, 'name': 'unplanned-dir', 'filetype': '1'}))
        dist = self.prepare_dist()
        (dist / '.hidden').mkdir()
        (dist / '.hidden/index.html').write_bytes(b'secret')
        self.assertEqual(plan_auto_diff(dist, {}), ['assets/new.js', 'assets/style.css', 'index.html'])
        self.assert_no_new_changes(lambda: self.deployer.publish(dist, ['.hidden/index.html']))

    def test_planned_directory_conflicting_with_file_or_symlink_stops_publish(self):
        self.stage()
        self.deployer.backup()
        self.backend.files[SITE + '/about'] = b'not a dir'
        dist = self.prepare_dist()
        (dist / 'about').mkdir()
        (dist / 'about/index.html').write_bytes(b'<h1>About</h1>')
        self.assert_no_new_changes(lambda: self.deployer.publish(dist, ['about/index.html']))

    def test_live_site_matches_detects_ssg_route_changes_and_accepts_canonical_urls(self):
        dist = self.prepare_dist()
        (dist / 'about').mkdir()
        (dist / 'about/index.html').write_bytes(b'<h1>About v2</h1><script src="/assets/new.js"></script>')
        (dist / 'sitemap.xml').write_bytes(b'<urlset/>')
        (dist / 'robots.txt').write_bytes(b'User-agent: *\nAllow: /\n')

        live = {
            '/': (dist / 'index.html').read_bytes(),
            '/about': (dist / 'about/index.html').read_bytes(),
            '/assets/new.js': (dist / 'assets/new.js').read_bytes(),
            '/assets/style.css': (dist / 'assets/style.css').read_bytes(),
            '/sitemap.xml': (dist / 'sitemap.xml').read_bytes(),
            '/robots.txt': (dist / 'robots.txt').read_bytes(),
        }

        def fake_public(path):
            if path in ('/index.html', '/about/index.html'):
                raise SafetyError('HTTP redirect refused')
            if path not in live:
                raise SafetyError('Not found')
            return live[path]

        with patch('deploy_hosting.public_download', side_effect=fake_public):
            self.assertTrue(live_site_matches(dist))
            live['/about'] = b'<h1>Stale About</h1>'
            self.assertFalse(live_site_matches(dist))

        # live_site_matches requires active redirect and 404 rules when dist/.htaccess exists.
        live['/about'] = (dist / 'about/index.html').read_bytes()
        (dist / '.htaccess').write_bytes(b'RewriteEngine On\n')
        with patch('deploy_hosting.public_download', side_effect=fake_public), \
                patch('deploy_hosting.live_htaccess_rules_active', return_value=False):
            self.assertFalse(live_site_matches(dist))
        with patch('deploy_hosting.public_download', side_effect=fake_public), \
                patch('deploy_hosting.live_htaccess_rules_active', return_value=True):
            self.assertTrue(live_site_matches(dist))

        # Unexpected redirect on non-index assets still fails verification.
        with patch('deploy_hosting.public_download', side_effect=SafetyError('HTTP redirect refused')):
            self.assertFalse(live_site_matches(dist))

    def test_publish_orders_assets_inner_html_index_then_htaccess_last(self):
        self.stage()
        self.deployer.probe()
        self.deployer.backup()
        dist = self.prepare_dist()
        (dist / 'about').mkdir()
        (dist / 'about/index.html').write_bytes(b'<h1>About</h1><script src="/assets/new.js"></script>')
        (dist / '.htaccess').write_bytes(b'DirectorySlash Off\nRewriteEngine On\n')
        targets = plan_auto_diff(dist, self.deployer._backup['files'])

        def fake_public(path):
            if path in ('/index.html', '/about/index.html'):
                raise SafetyError('HTTP redirect refused')
            if path == '/':
                return self.backend.files[SITE + '/index.html']
            if path == '/about':
                return self.backend.files[SITE + '/about/index.html']
            return self.backend.files[SITE + path]

        with patch('deploy_hosting.public_download', side_effect=fake_public):
            self.deployer.publish(dist, targets)

        moved_targets = [
            bytes.fromhex(p['dirlist']).decode() + '/' + p['elid']
            for _, p in self.backend.live_writes()
        ]
        self.assertEqual(moved_targets[0], SITE + '/assets/new.js')
        self.assertEqual(moved_targets[1], SITE + '/about/index.html')
        self.assertEqual(moved_targets[2], SITE + '/index.html')
        self.assertEqual(moved_targets[3], SITE + '/.htaccess')
        self.assertEqual(self.backend.files[SITE + '/.htaccess'], (dist / '.htaccess').read_bytes())
        self.deployer.cleanup()

    def test_htaccess_crlf_empty_invalid_or_nested_refused(self):
        self.stage()
        self.deployer.backup()
        dist = self.prepare_dist()
        (dist / 'about').mkdir()
        (dist / 'about/.htaccess').write_bytes(b'RewriteEngine On\n')
        self.assert_no_new_changes(lambda: self.deployer.publish(dist, ['about/.htaccess']))
        for bad in (b'', b'RewriteEngine On\r\n', b'Deny from all\n', b'\xff\xfe'):
            with self.subTest(bad=bad):
                (dist / '.htaccess').write_bytes(bad)
                self.assert_no_new_changes(lambda: self.deployer.publish(dist, ['.htaccess']))

    def test_failed_live_check_after_htaccess_automatically_restores_previous_htaccess(self):
        self.stage()
        self.deployer.probe()
        self.deployer.backup()
        original_htaccess = self.backend.files[SITE + '/.htaccess']
        dist = self.prepare_dist()
        (dist / '.htaccess').write_bytes(b'RewriteEngine On\nBadRule\n')
        targets = plan_auto_diff(dist, self.deployer._backup['files'])

        def broken_after_htaccess(path):
            if self.backend.files[SITE + '/.htaccess'] != original_htaccess:
                raise SafetyError('Simulated 500 after .htaccess')
            if path == '/index.html':
                return self.backend.files[SITE + '/index.html']
            return self.backend.files[SITE + path]

        with patch('deploy_hosting.public_download', side_effect=broken_after_htaccess), \
                patch('deploy_hosting.time.sleep'):
            with self.assertRaises(SafetyError) as ctx:
                self.deployer.publish(dist, targets)
        self.assertIn('previous .htaccess restored', str(ctx.exception))
        self.assertEqual(self.backend.files[SITE + '/.htaccess'], original_htaccess)
        self.deployer.cleanup()


if __name__ == '__main__':
    unittest.main()
