"""Safety regression tests for Explicit FTPS deployer (in-memory only; no network or credentials)."""

import ftplib
import os
import pathlib
import tempfile
import unittest
from unittest.mock import patch

from deploy_ftps import (
    FtpsDeployer,
    ReusedSessionFTP_TLS,
    SafetyError,
    digest,
    main,
    validate_relative_path,
)


class FakeFTPS:
    def __init__(self):
        self.directories = {'www', 'www/star40.ru', 'www/star40.ru/assets', 'www/star40.ru/docs'}
        self.files = {
            'www/star40.ru/index.html': b'old index',
            'www/star40.ru/.htaccess': b'RewriteEngine On\n',
            'www/star40.ru/assets/old.js': b'old JS',
            'www/star40.ru/assets/style.css': b'old CSS',
            'www/star40.ru/docs/old.pdf': b'%PDF-1.7\nold',
        }
        self.commands = []

    def retrbinary(self, cmd, callback):
        self.commands.append(cmd)
        path = cmd[len('RETR '):]
        if path not in self.files:
            raise ftplib.error_perm('550 No such file')
        callback(self.files[path])

    def storbinary(self, cmd, fp):
        self.commands.append(cmd)
        path = cmd[len('STOR '):]
        parent = str(pathlib.PurePosixPath(path).parent)
        if parent not in self.directories:
            raise ftplib.error_perm('550 Missing directory')
        self.files[path] = fp.read()

    def mlsd(self, path, facts=None):
        self.commands.append(f'MLSD {path}')
        if path not in self.directories:
            raise ftplib.error_perm('550 No such dir')
        for full, content in sorted(self.files.items()):
            if str(pathlib.PurePosixPath(full).parent) == path:
                yield pathlib.PurePosixPath(full).name, {'type': 'file', 'size': str(len(content))}

    def nlst(self, path):
        self.commands.append(f'NLST {path}')
        if path not in self.directories:
            raise ftplib.error_perm('550 No such dir')
        return [p for p in sorted(self.files) if str(pathlib.PurePosixPath(p).parent) == path]

    def mkd(self, path):
        self.commands.append(f'MKD {path}')
        if path in self.directories:
            raise ftplib.error_perm('550 Exists')
        self.directories.add(path)

    def quit(self):
        self.commands.append('QUIT')


class FtpsDeploySafetyTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.fake = FakeFTPS()
        self.deployer = FtpsDeployer(self.fake)

    def prepare_dist(self):
        dist = pathlib.Path(self.temporary.name) / 'dist'
        (dist / 'assets').mkdir(parents=True)
        (dist / 'docs').mkdir(parents=True)
        (dist / 'assets/new.js').write_bytes(b'new JS\x00\r\n')
        (dist / 'assets/style.css').write_bytes(b'old CSS')
        (dist / 'docs/old.pdf').write_bytes(b'%PDF-1.7\nold')
        (dist / 'docs/new.pdf').write_bytes(b'%PDF-1.7\n2027')
        (dist / '.htaccess').write_bytes(b'malicious rewrite')
        (dist / 'index.html').write_bytes(
            b'<script src="/assets/new.js"></script><link href="/assets/style.css">')
        return dist

    def test_delete_and_rmd_always_forbidden(self):
        client = ReusedSessionFTP_TLS()
        with self.assertRaises(SafetyError):
            client.delete('www/star40.ru/index.html')
        with self.assertRaises(SafetyError):
            client.rmd('www/star40.ru/assets')

    def test_dot_files_and_traversal_rejected(self):
        for bad in ('.htaccess', '/index.html', '../secret', 'docs/.env', 'a\\b', 'docs/a%20b'):
            with self.subTest(bad=bad):
                with self.assertRaises(SafetyError):
                    validate_relative_path(bad)

    def test_ci_env_refused_outside_github_actions(self):
        with patch.dict(os.environ, {'GITHUB_ACTIONS': '', 'REGRU_PASSWORD': 'secret'}, clear=False):
            with self.assertRaises(SafetyError):
                from deploy_ftps import connect_ftps
                connect_ftps(ci_env=True)
        with patch.dict(os.environ, {'GITHUB_ACTIONS': 'true', 'REGRU_PASSWORD': ''}, clear=False):
            with self.assertRaises(SafetyError):
                from deploy_ftps import connect_ftps
                connect_ftps(ci_env=True)

    def test_skip_if_live_matches_never_connects(self):
        dist = self.prepare_dist()
        with patch('sys.argv', ['deploy_ftps.py', '--publish', '--ci-env', '--skip-if-live-matches', '--dist', str(dist)]), \
                patch('deploy_ftps.live_site_matches', return_value=True), \
                patch('deploy_ftps.connect_ftps') as connect_mock:
            main()
        connect_mock.assert_not_called()

    def test_resolve_site_root_requires_index_and_htaccess(self):
        del self.fake.files['www/star40.ru/.htaccess']
        with self.assertRaises(SafetyError):
            self.deployer.resolve_site_root()

    def test_plan_changes_selects_only_new_and_changed_files(self):
        dist = self.prepare_dist()
        self.deployer.resolve_site_root()
        self.assertEqual(
            self.deployer.plan_changes(dist),
            ['assets/new.js', 'docs/new.pdf', 'index.html'],
        )

    def test_publish_orders_resources_before_index_preserves_old_assets_and_htaccess(self):
        dist = self.prepare_dist()
        self.deployer.resolve_site_root()
        targets = self.deployer.plan_changes(dist)
        with patch('deploy_ftps.public_download', side_effect=lambda p: self.fake.files['www/star40.ru' + p]):
            self.deployer.publish(dist, targets)
        stors = [cmd for cmd in self.fake.commands if cmd.startswith('STOR ')]
        self.assertEqual(
            stors,
            [
                'STOR www/star40.ru/assets/new.js',
                'STOR www/star40.ru/docs/new.pdf',
                'STOR www/star40.ru/index.html',
            ],
        )
        self.assertIn('www/star40.ru/assets/old.js', self.fake.files)
        self.assertEqual(self.fake.files['www/star40.ru/.htaccess'], b'RewriteEngine On\n')
        self.assertEqual(digest(self.fake.files['www/star40.ru/docs/new.pdf']), digest(b'%PDF-1.7\n2027'))

    def test_unavailable_html_asset_blocks_index_upload(self):
        dist = self.prepare_dist()
        self.deployer.resolve_site_root()
        with patch('deploy_ftps.public_download', return_value=b'wrong'), \
                patch('deploy_ftps.time.sleep'):
            with self.assertRaises(SafetyError):
                self.deployer.publish(dist, ['index.html'])
        stors = [cmd for cmd in self.fake.commands if cmd.startswith('STOR ')]
        self.assertEqual(stors, [])


if __name__ == '__main__':
    unittest.main()
