#!/bin/sh

WEBTEX_HOME="$HOME/.webtex"

add_paths() {
  [ -d "$WEBTEX_HOME/node/bin" ] && PATH="$WEBTEX_HOME/node/bin:$PATH"
  for dir in "$HOME/.TinyTeX/bin"/* "$HOME/Library/TinyTeX/bin"/*; do
    [ -d "$dir" ] && PATH="$dir:$PATH"
  done
  export PATH
}

node_ok() {
  command -v node >/dev/null 2>&1 &&
    node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)' >/dev/null 2>&1
}

add_paths
