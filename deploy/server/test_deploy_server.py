import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest

from deploy_server import DeployServer, LEGACY_RECEIVER_SHA
from test_client_assets import package


class DeployServerTests(unittest.TestCase):
    def test_receiver_handshake_and_upload(self):
        token = 't' * 48
        with tempfile.TemporaryDirectory() as temp, DeployServer(('127.0.0.1', 0), {'tactical': token}, Path(temp)) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                def post(body=b'', protocol='1', authorized=True, legacy_sha=None):
                    headers = ({'X-PIL-Receiver-SHA256': legacy_sha} if legacy_sha is not None
                               else {'X-PIL-Receiver-Protocol': protocol})
                    if authorized:
                        headers['Authorization'] = 'Bearer ' + token
                    connection = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=3)
                    try:
                        connection.request('POST', '/_deploy/tactical', body, headers)
                        response = connection.getresponse()
                        return response.status, json.loads(response.read())
                    finally:
                        connection.close()

                self.assertEqual(post(authorized=False)[0], 403)
                self.assertEqual(post(protocol='2'), (409, {'ok': False, 'error': 'receiver-version-mismatch'}))
                self.assertEqual(post(), (200, {'ok': True}))
                self.assertEqual(post(legacy_sha=LEGACY_RECEIVER_SHA), (200, {'ok': True}))
                self.assertEqual(post(legacy_sha='0' * 64)[0], 409)
                self.assertEqual(list(Path(temp).iterdir()), [])
                data, _ = package()
                self.assertEqual(post(data.getvalue(), protocol='2')[0], 409)
                self.assertEqual(post(data.getvalue())[0], 200)
                self.assertTrue((Path(temp) / 'tactical/current/index.html').is_file())
            finally:
                server.shutdown()
                worker.join()
