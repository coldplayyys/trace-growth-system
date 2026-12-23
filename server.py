from __future__ import annotations

import argparse
import json
import os
import socket
import sys
import threading
import time
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data.json"
MAX_BODY_BYTES = 5 * 1024 * 1024
WRITE_LOCK = threading.Lock()


def local_ipv4_addresses() -> list[str]:
    addresses: set[str] = set()
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            addresses.add(sock.getsockname()[0])
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            address = info[4][0]
            if not address.startswith("127."):
                addresses.add(address)
    except OSError:
        pass
    return sorted(address for address in addresses if address and address != "0.0.0.0")


def validate_state(value: object) -> bool:
    return (
        isinstance(value, dict)
        and isinstance(value.get("profile"), dict)
        and isinstance(value.get("tasks"), list)
    )


class TraceHandler(SimpleHTTPRequestHandler):
    server_version = "TraceGrowth/2.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def send_json(self, status: HTTPStatus, payload: dict | None = None) -> None:
        body = b""
        if payload is not None:
            body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/state":
            if not DATA_FILE.exists():
                self.send_json(HTTPStatus.NO_CONTENT)
                return
            try:
                payload = json.loads(DATA_FILE.read_text(encoding="utf-8"))
                if not validate_state(payload):
                    raise ValueError("invalid saved state")
                self.send_json(HTTPStatus.OK, payload)
            except (OSError, ValueError, json.JSONDecodeError) as error:
                self.send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"error": "state_read_failed", "detail": str(error)},
                )
            return
        if path == "/api/health":
            self.send_json(HTTPStatus.OK, {"ok": True})
            return
        super().do_GET()

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        if path != "/api/state":
            self.send_json(HTTPStatus.NOT_FOUND, {"error": "not_found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid_content_length"})
            return
        if length <= 0 or length > MAX_BODY_BYTES:
            self.send_json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, {"error": "invalid_body_size"})
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            if not validate_state(payload):
                raise ValueError("profile and tasks are required")
        except (UnicodeDecodeError, ValueError, json.JSONDecodeError) as error:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "invalid_json", "detail": str(error)})
            return

        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        temp_file = DATA_FILE.with_suffix(".json.tmp")
        with WRITE_LOCK:
            try:
                temp_file.write_text(
                    json.dumps(payload, ensure_ascii=False, indent=2),
                    encoding="utf-8",
                )
                os.replace(temp_file, DATA_FILE)
            except OSError as error:
                temp_file.unlink(missing_ok=True)
                self.send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"error": "state_write_failed", "detail": str(error)},
                )
                return
        self.send_json(HTTPStatus.OK, {"ok": True})

    def log_message(self, fmt: str, *args) -> None:
        if not urlparse(self.path).path.startswith("/api/") or sys.stderr is None:
            return
        try:
            super().log_message(fmt, *args)
        except (AttributeError, OSError, ValueError):
            pass


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Trace local-first growth workspace")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("TRACE_PORT", "8792")))
    parser.add_argument("--open", action="store_true", help="Open the local URL after startup")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    server = ThreadingHTTPServer((args.host, args.port), TraceHandler)
    print()
    print("Trace is running")
    print(f"Desktop: http://127.0.0.1:{args.port}/")
    addresses = local_ipv4_addresses()
    if addresses:
        print("Mobile (same Wi-Fi):")
        for address in addresses:
            print(f"  http://{address}:{args.port}/")
    print()
    print("Data is stored locally in data.json.")
    print()
    if args.open:
        threading.Thread(
            target=lambda: (time.sleep(0.8), webbrowser.open(f"http://127.0.0.1:{args.port}/")),
            daemon=True,
        ).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
