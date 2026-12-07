"""Starts both servers, shuts both down on Ctrl-C or if either exits."""

import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
env = dict(os.environ, PYTHONPATH=str(ROOT / "backend"))
processes = []


def stop(*_):
    for p in processes:
        if p.poll() is None:
            try:
                os.killpg(p.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
    for p in processes:
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            os.killpg(p.pid, signal.SIGKILL)


signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
try:
    for port in (8765, 5173):
        with socket.socket() as probe:
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                probe.bind(("127.0.0.1", port))
            except OSError:
                sys.exit(
                    f"DotCraft cannot start: port {port} is already in use. Stop the existing DotCraft instance or edit the ports in scripts/dev.py and frontend/vite.config.ts."
                )
    processes.append(
        subprocess.Popen(
            [
                str(ROOT / ".venv/bin/python"),
                "-m",
                "uvicorn",
                "app.main:app",
                "--host",
                "127.0.0.1",
                "--port",
                "8765",
            ],
            cwd=ROOT,
            env=env,
            start_new_session=True,
        )
    )
    processes.append(
        subprocess.Popen(
            ["npm", "run", "dev", "--prefix", "frontend"],
            cwd=ROOT,
            start_new_session=True,
        )
    )
    print(
        "\nDotCraft: http://127.0.0.1:5173   API: http://127.0.0.1:8765/docs\n",
        flush=True,
    )
    while all(p.poll() is None for p in processes):
        time.sleep(0.5)
except KeyboardInterrupt:
    pass
finally:
    stop()
