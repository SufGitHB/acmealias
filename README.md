# AcmeAlias guide: DNS-01 certificates without DNS credentials

An explainer, a reference document and a working Traefik example for using [AcmeAlias](https://www.acmealias.com/) (or any acme-dns style responder) to get Let’s Encrypt certificates, including wildcards, without giving your ACME client a DNS provider token.

> Unofficial. This repository is not affiliated with AcmeAlias, Let’s Encrypt or Traefik Labs. It was written from the public AcmeAlias website and a description of a local demo stack. Check the AcmeAlias site for current behaviour.

## What is in this repository

| Path | Contents |
|---|---|
| `docs/index.html` | Interactive nine-step walkthrough of the validation flow (open it in a browser) |
| `docs/documentation.md` | Full reference documentation |
| `examples/traefik/` | Docker Compose and Traefik configuration using the `httpreq` provider |

## The idea in four lines

1. You publish one permanent CNAME: `_acme-challenge.example.com` points to your alias.
2. Your ACME client sends each challenge value to AcmeAlias with a small API key.
3. Let’s Encrypt follows the CNAME and reads the TXT value from AcmeAlias.
4. Your DNS provider token never leaves your hands.

## Quick start

1. Add your domain in the AcmeAlias console and publish the CNAME it shows you.
2. Edit `examples/traefik/traefik.yml` and `examples/traefik/dynamic/shop.yml`: replace `example.com` and `you@example.com`.
3. Copy `examples/traefik/.env.example` to `examples/traefik/.env`, fill in your key and run `chmod 600 .env`.
4. Start it:

```
cd examples/traefik
docker compose up -d
docker compose logs -f traefik
```

For a first test, uncomment the `caServer` line in `traefik.yml` to use the Let’s Encrypt staging CA, then switch back and delete `letsencrypt/acme.json`.

## View the walkthrough online

Open `docs/index.html` locally, or enable GitHub Pages: Settings, Pages, deploy from branch `main`, folder `/docs`.

## Security notes

- Never commit `.env` or `acme.json`. The included `.gitignore` excludes them.
- Publish a CAA record with `accounturi` so only your ACME account can request certificates for your domain. See the documentation, section 10.3.

## Documentation

Read [docs/documentation.md](docs/documentation.md).
