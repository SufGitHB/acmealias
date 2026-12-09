#!/usr/bin/env bash
# Unit tests, both halves. Database-backed tests skip unless TEST_DATABASE_URL
# is set — run scripts/test-integration.sh for those.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

need go

say "go tests"
( cd backend && go test ./... "$@" )

if [ "${SKIP_FRONTEND:-}" = "1" ]; then
  warn "frontend tests skipped (SKIP_FRONTEND=1)"
  exit 0
fi

# No hex colours in component styles or styles.scss (redesign-ui-idp-kit, design D8, task 9.5).
# Every colour is a token: the hex values live in one file, the kit's _tokens.scss, and everything
# else reads var(--…). Scanned: *.scss and *.css under frontend/projects, and in *.ts the `styles:`
# literal and any style="…" attribute. Comments are skipped, and only declaration values count, so
# an id selector such as #add is not a colour.
#
# The one exemption is _tokens.scss. The brand SVGs in frontend/public/brand/ keep their literal
# fills on purpose and are not scanned: the favicon and the files linked as images are drawn outside
# the page, where no CSS variable reaches them. The in-page mark (kit/brand-mark.ts) has no fill of
# its own; it reads --color-brand-mark, so it needs no exemption.
say "frontend: no hex colours outside the tokens"
need perl
hex_found="$(find frontend/projects \( -name '*.scss' -o -name '*.css' -o -name '*.ts' \) \
    ! -path 'frontend/projects/shared/src/kit/styles/_tokens.scss' -print0 |
  xargs -0 perl -0777 -ne '
    my @css;
    if ($ARGV =~ /\.ts$/) {
      push @css, $1 while /\bstyles:\s*\[?\s*`((?:[^`\\]|\\.)*)`/gs;
      push @css, $1 while /\bstyle="([^"]*)"/g;
    } else {
      push @css, $_;
    }
    for my $c (@css) {
      $c =~ s{/\*.*?\*/}{}gs;              # block comments
      $c =~ s{(^|\s)//[^\n]*}{$1}g;        # line comments (scss)
      while ($c =~ /[\w-]+\s*:([^;{}]*)(?=[;}"]|$)/g) {
        my $v = $1;
        print "$ARGV: $1\n" while $v =~ /(#[0-9a-fA-F]{3,8})\b/g;
      }
    }
  ')"
if [ -n "$hex_found" ]; then
  printf '%s\n' "$hex_found" >&2
  die "hex colours outside frontend/projects/shared/src/kit/styles/_tokens.scss: use a token"
fi

# Vitest in jsdom: no browser needed (redesign-ui-idp-kit, design D2).
say "frontend tests"
( cd frontend && npx ng test console --watch=false && npx ng test shared --watch=false && npx ng test admin --watch=false )
