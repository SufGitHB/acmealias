#!/usr/bin/env bash
# Production build: the Angular bundle first, because the Go build embeds it.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

need go; need npx

say "building the consoles"
( cd frontend && npx ng build console && npx ng build admin )

say "building binary"
( cd backend && go build ./... )

say "built"
