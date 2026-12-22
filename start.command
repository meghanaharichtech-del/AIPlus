#!/bin/bash
# Installs packages (first run) and starts the site at http://localhost:3000
cd "$(dirname "$0")" || exit 1
command -v npm >/dev/null || { echo "Install Node.js 20.9 or newer from https://nodejs.org"; exit 1; }
npm install || exit 1
(sleep 6 && open http://localhost:3000) &
npm run dev
