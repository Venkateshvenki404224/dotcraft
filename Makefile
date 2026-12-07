.PHONY: setup dev test build start samples
setup:
	test -x .venv/bin/python || uv venv --python 3.12 .venv
	uv pip install --python .venv/bin/python -r backend/requirements-lock.txt
	SCARF_ANALYTICS=false npm ci --prefix frontend

dev:
	.venv/bin/python scripts/dev.py

test:
	PYTHONPATH=backend .venv/bin/python -m pytest backend/tests -q
	npm run build --prefix frontend

build:
	npm run build --prefix frontend

start: build
	PYTHONPATH=backend .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8765

samples:
	PYTHONPATH=backend .venv/bin/python scripts/export_samples.py

# Run with make dev already active (one-time: cd frontend && npx playwright install chromium).
test-e2e:
	cd frontend && npm run test:e2e
