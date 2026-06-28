#!/usr/bin/env bash
set -e

VENV=".venv"

if [ ! -d "$VENV" ]; then
  echo "Creating virtual environment..."
  python3.10 -m venv $VENV
  $VENV/bin/pip install -q --upgrade pip poetry
fi

echo "Installing dependencies..."
$VENV/bin/poetry install --only main --no-root

echo ""
echo "Starting Melody Guesser at http://localhost:8000"
echo ""
$VENV/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
