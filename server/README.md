# AcmeAlias server (self-hosted) — real config

This folder runs your **own AcmeAlias server** (`acmeservice`): the authoritative DNS responder + the HTTP API/console.  
With this, Traefik (or cert-manager/acme.sh/lego) talks to *your* server instead of `api.acmealias.com`, and you keep full control.

> **You need a real server for this to work on the internet:** a public static IP, ports **53/UDP and 53/TCP** open, and a DNS zone delegated to this server. It will not work from a machine behind NAT without public port 53 forwarding. The config below is the real one to deploy on that server.

## What this server does

- Listens on **:53** (DNS). It answers `_acme-challenge` TXT queries during ACME DNS-01 validation.
- Listens on **:8080** (HTTP). It serves the console UI and the API (`/api/http-01/` for the `httpreq` provider, `/api/v1/*` for the console).
- Stores accounts/domains/keys in **PostgreSQL**.

## 1. DNS delegation (one-time, at your registrar / DNS host)

Pick a zone for AcmeAlias, e.g. `acmealias.example.com`, and delegate it to this server's public IP.

At the **parent zone** (`example.com`) add:

```dns
; delegate the acmealias zone to your server
acmealias   300  IN  NS   ns1.example.com.
acmealias   300  IN  NS   ns2.example.com.

; glue records (required because the NS names are inside example.com)
ns1         300  IN  A    <YOUR_SERVER_PUBLIC_IPV4>
ns1         300  IN  AAAA <YOUR_SERVER_PUBLIC_IPV6>   ; if you have IPv6
ns2         300  IN  A    <YOUR_SERVER_PUBLIC_IPV4>
ns2         300  IN  AAAA <YOUR_SERVER_PUBLIC_IPV6>
```

Then in `.env` set:
- `ACME_ZONE=acmealias.example.com`
- `ACME_NS_NAMES=ns1.example.com,ns2.example.com`
- `ACME_SOA_PRIMARY_NS=ns1.example.com`

> Port 53 must be free on the server. If something else uses it (e.g. systemd-resolved stub, PowerDNS, bind), stop/disable that service first.

## 2. Run the server

```bash
cd server
cp .env.example .env
# edit .env: set POSTGRES_PASSWORD (same in both places), ACME_ZONE/NS, and OIDC values
chmod 600 .env

docker compose up -d
docker compose logs -f acmealias
```

Check it:

```bash
curl -s http://127.0.0.1:8080/healthz   # {"status":"ok"}
curl -s http://127.0.0.1:8080/readyz    # {"status":"ready"}
dig @127.0.0.1 -p 53 acmealias.example.com SOA +short
```

From the internet (after delegation propagates):

```bash
dig @<YOUR_SERVER_PUBLIC_IP> acmealias.example.com SOA +short
```

## 3. Put the console/API behind HTTPS (reverse proxy)

Expose `127.0.0.1:8080` as `https://console.example.com` (and/or `https://api.example.com`) with your reverse proxy (Traefik/Nginx/Caddy). **Block these paths publicly**:

- `/metrics`
- `/api/admin/`

Also set `ACME_TRUSTED_PROXY_CIDRS` in `.env` to your proxy's IP so real client IPs are trusted (needed if you restrict API keys by source IP).

> The console needs an **OIDC** provider (authentik/keycloak). Configure a confidential OIDC client whose redirect URI is `https://console.example.com/api/v1/auth/callback`, then put issuer/client id/secret/redirect in `.env`.

## 4. Connect Traefik to YOUR AcmeAlias server (request a cert)

Once the server is up and reachable at `https://api.example.com` (or directly), do this:

### 4.1 Create an account, a project and an API key (console)

1. Sign in to `https://console.example.com`.
2. Create an account and a project (e.g. `default`).
3. Add the domain you want a cert for (e.g. `shop.example.com` or `*.example.com`).
4. Create an **API key**. The console shows the target value once, like:
   ```
   k_ABC123.<project>.<account>.acmealias.example.com
   ```
   Copy it — the secret is shown only once.

### 4.2 Add the permanent CNAME at your DNS provider (once per name)

For every name you want to validate, add a CNAME from `_acme-challenge.<name>` to the target the console gave you:

```dns
_acme-challenge.shop.example.com.  300  IN  CNAME  k_ABC123.default.myaccount.acmealias.example.com.
```

For a wildcard cert, the CNAME goes on the base name:

```dns
_acme-challenge.example.com.       300  IN  CNAME  k_ABC123.default.myaccount.acmealias.example.com.
```

Verify it resolves:

```bash
dig _acme-challenge.shop.example.com CNAME +short
# -> k_ABC123.default.myaccount.acmealias.example.com.
```

### 4.3 Configure Traefik to use your server

In your Traefik static config (`traefik.yml`):

```yaml
certificatesResolvers:
  acmealias:
    acme:
      email: you@example.com
      storage: /letsencrypt/acme.json
      # caServer: https://acme-staging-v02.api.letsencrypt.org/directory  # staging first
      dnsChallenge:
        provider: httpreq
        # optional but recommended: wait for your DNS to be visible
        resolvers:
          - "1.1.1.1:53"
          - "8.8.8.8:53"
```

In the Traefik environment (`.env` / compose `env_file`), point httpreq at **your** server and pass the API key:

```env
HTTPREQ_ENDPOINT=https://console.example.com            # or https://api.example.com (your server)
HTTPREQ_USERNAME=default.myaccount                      # <project>.<account>
HTTPREQ_PASSWORD=<THE_API_KEY_SECRET_SHOWN_ONCE>        # the secret part of the key
HTTPREQ_MODE=RAW
# HTTPREQ_HTTP_TIMEOUT=30
```

> `HTTPREQ_ENDPOINT` must be the base URL of **your** AcmeAlias server (the one serving `/api/http-01/`). This is the only difference vs. the hosted service.

### 4.4 Request a cert (Traefik does it automatically)

Attach the resolver to a router (dynamic config), e.g. `examples/traefik/dynamic/shop.yml`:

```yaml
http:
  routers:
    shop:
      rule: Host(`shop.example.com`)
      entryPoints: [websecure]
      service: shop
      tls:
        certResolver: acmealias          # <- this triggers the cert request
  services:
    shop:
      loadBalancer:
        servers:
          - url: http://shop:80
```

Then start/restart Traefik. Watch the logs — Traefik will:
1. ask Let's Encrypt for a cert for `shop.example.com`,
2. receive a DNS-01 challenge,
3. POST the TXT value to your AcmeAlias server (`httpreq`),
4. Let's Encrypt checks the TXT via DNS (follows your CNAME to your server),
5. Traefik receives the signed certificate and stores it in `letsencrypt/acme.json`.

Force a fresh test (staging): delete `letsencrypt/acme.json` and restart Traefik, or use the staging `caServer` first.

## 5. How the cert request flows (summary)

```
Traefik --(httpreq POST TXT)--> your AcmeAlias server (:8080)
                                       |
                                  stores challenge
                                       |
Let's Encrypt --(DNS TXT query)--> your AcmeAlias DNS (:53)  <-- CNAME from your domain
                                       |
                                 answers TXT value
                                       |
Let's Encrypt issues cert -----------> Traefik saves it
```

## 6. Notes

- Port 53 must be free on the host (only one DNS server can bind it). If another DNS service is using it (systemd-resolved stub, bind, PowerDNS, dnsmasq, etc.), stop/disable it or bind AcmeAlias to a different host/IP.
- Do **not** run AcmeAlias and another DNS server on the same IP:53.
- The full upstream source/production stack (with bundled authentik) is at https://github.com/rmalchow/acmealias (`production/` + `docs/installation.md`).
