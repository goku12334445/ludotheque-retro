#!/bin/sh
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then exec python3 server.py; fi
echo "Python 3 n'est pas installe (https://www.python.org/downloads/)."
