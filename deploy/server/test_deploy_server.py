import hashlib
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest

from deploy_server import DeployServer
from test_client_assets import package


class DeployServerTests(unittest.TestCase):
    def test_receiver_handshake_and_upload(self):
        token = 't' * 48
        receiver_sha = hashlib.sha256(Path(__file__).with_name('receive.py').read_bytes()).hexdigest()
        with tempfile.TemporaryDirectory() as temp, DeployServer(('127.0.0.1', 0), {'tactical': token}, Path(temp)) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                def post(body=b'', digest=receiver_sha, authorized=True):
                    headers = {'X-PIL-Receiver-SHA256': digest}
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
                self.assertEqual(post(digest='0' * 64), (409, {'ok': False, 'error': 'receiver-version-mismatch'}))
                self.assertEqual(post(), (200, {'ok': True}))
                self.assertEqual(list(Path(temp).iterdir()), [])
                data, _ = package()
                self.assertEqual(post(data.getvalue(), digest='0' * 64)[0], 409)
                self.assertEqual(post(data.getvalue())[0], 200)
                self.assertTrue((Path(temp) / 'tactical/current/index.html').is_file())
            finally:
                server.shutdown()
                worker.join()
