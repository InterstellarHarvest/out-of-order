#!/bin/zsh -l
# Double-click to start the local storyboard server and open it in your browser.
# Close this Terminal window to stop the server.
cd "$(dirname "$0")" || exit 1
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
command -v node >/dev/null || { echo "Node.js not found. Install it from https://nodejs.org"; read -k1 "?Press any key to close."; exit 1; }
node serve.js --update --open
status=$?
[ $status -ne 0 ] && read -k1 "?Server stopped (exit $status). Press any key to close."
