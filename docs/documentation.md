# AcmeAlias: DNS-01 certificates without DNS credentials

Reference documentation, prepared December 20, 2026 from acmealias.com and a local stack walkthrough. Statements about the hosted service come from its website. Statements about the local stack come from the walkthrough text and were not tested by the author.

## 1. Summary

AcmeAlias answers one question for a certificate authority: what is the TXT value for this challenge name? You publish one permanent CNAME at your DNS provider. After that, your ACME client (Traefik, cert-manager, acme.sh and others) sends each challenge value to AcmeAlias instead of to your DNS provider. Your DNS provider token never leaves your hands.

## 2. The problem it solves

A wildcard certificate (`*.example.com`) from Let’s Encrypt requires the DNS-01 challenge: a temporary TXT record at `_acme-challenge.example.com`. Normally the ACME client creates it through your DNS provider’s API, using a token that can change every record in the zone. That token ends up in load balancer configuration and in backups. AcmeAlias removes the need to hand that token to the client.

## 3. The core idea

Publish one CNAME, once, by hand:

```
_acme-challenge.shop.example.com.  300  IN  CNAME  k7f2q.edgedns.cloud.
```

- Your zone stays with your current DNS provider.
- The alias zone (`edgedns.cloud` on the hosted service) is answered by AcmeAlias.
- The CNAME never changes, including across renewals.
- AcmeAlias answers the TXT query only while a validation is in progress, then withdraws the value.

## 4. Who does what

| Party | Role |
|---|---|
| ACME client (for example Traefik) | Asks the CA for a certificate, publishes the challenge value through AcmeAlias, keeps the private key |
| Let’s Encrypt | Issues the challenge, checks DNS, issues the certificate |
| Your DNS provider | Holds your zone and the one CNAME |
| AcmeAlias | Stores the challenge value, answers the TXT query for the alias name, logs every challenge |

AcmeAlias does not host your DNS, does not issue certificates and never holds a private key.

## 5. The nine-step flow

1. The client asks Let’s Encrypt for a certificate for `example.com` and `*.example.com`.
2. Let’s Encrypt returns a challenge value to publish as a TXT record.
3. The client sends the value to AcmeAlias with a small API key (`POST /present` for httpreq clients, `/update` for acme-dns clients). AcmeAlias checks the key, its grants, the caller IP and the expiry, then stores the value.
4. Let’s Encrypt asks for the TXT record at `_acme-challenge.example.com`.
5. Your DNS provider answers with the CNAME to the alias, because it has no TXT there.
6. Let’s Encrypt follows the CNAME and asks AcmeAlias for the TXT record of the alias name.
7. AcmeAlias answers with the value. It matches the one from step 2, so control of the domain is proven.
8. Let’s Encrypt issues the certificate to the client.
9. The client calls `POST /cleanup` and AcmeAlias withdraws the value.

In the local stack described in section 12, the answer carries a 30 second TTL and the value lives at most one hour.

## 6. One-time setup per domain

1. **Add the domain** in the AcmeAlias console: a name such as `shop.example.com`, or `*.example.com` for a wildcard. A wildcard and its apex share one challenge name, so one CNAME covers both.
2. **Receive an alias.** AcmeAlias gives you one random label inside its zone, created with the domain and never changed. It is random on purpose, so nobody can compute it from a domain name and learn whether a company is a customer.
3. **Publish the CNAME** at your DNS provider, at `_acme-challenge.<your name>`. For a wildcard the record is at `_acme-challenge.example.com`, without the `*`.
4. **Publish CAA records** that pin issuance to your own ACME account (section 10.3).
5. **Point your ACME client at AcmeAlias** (section 7).
6. **Request the certificate** and verify (section 8).

## 7. Client configuration

### 7.1 Traefik (httpreq provider)

The console gives you an API key with a username and a password. Traefik uses the lego `httpreq` provider.

```yaml
certificatesResolvers:
  acmealias:
    acme:
      email: you@example.com
      storage: /letsencrypt/acme.json
      dnsChallenge:
        provider: httpreq
```

Environment variables:

```
HTTPREQ_ENDPOINT=https://api.acmealias.com/
HTTPREQ_USERNAME=<username of the key>
HTTPREQ_PASSWORD=<password of the key>
```

### 7.2 Complete example

A complete, file-based setup (static config, dynamic config, Compose file) is in `examples/traefik/`. Static configuration (entrypoints, resolvers, providers) lives in `traefik.yml`. Dynamic configuration (routers, services) lives in `dynamic/` and reloads without a restart. Putting the certificate request on the entrypoint means individual apps do not repeat the domain labels, and Traefik does not need the Docker socket.

### 7.3 About the Let’s Encrypt account and email

- You do not create an account by hand. Traefik registers one the first time it requests a certificate, using the configured email, and stores the account key in `acme.json`.
- One email is enough for the whole Traefik instance. It is only a contact address.
- Several domains can share one account and one resolver. Use several resolvers only for separate teams or environments, for example production and staging.
- Keep `acme.json`. If you lose it, Traefik creates a new account. If you use a CAA record with `accounturi`, update it, because a new account has a new URL.

### 7.4 acme-dns clients

cert-manager, acme.sh, win-acme, Posh-ACME, Certify The Web and others speak the acme-dns protocol. The console gives you a credentials file. **Place it before the client’s first run.** Left alone, most of these clients try to register a new acme-dns account, and AcmeAlias does not mint accounts that way: accounts and domains are created deliberately in the console.

## 8. How to verify

Both checks use the public internet and need no account.

```
dig +short _acme-challenge.shop.example.com CNAME
# expected: your alias, published once by you

dig +short <alias> TXT
# expected: empty, except while a validation is in flight
```

If the first command returns nothing, the CNAME is missing or has not propagated. If the second command always returns a value, a cleanup call did not happen.

## 9. Wildcards and several domains

- Each name has its own CNAME and its own alias: `shop.example.com` and `blog.example.com` need two CNAMEs.
- `example.com` and `*.example.com` share one challenge name, so one CNAME covers both. Two TXT values are published at once.
- A wildcard also covers any subdomain, so with many subdomains a wildcard needs only one CNAME.
- Port 53 must answer over TCP as well as UDP. Two TXT values make the reply too large for UDP, and the CA retries over TCP.

## 10. Security model

### 10.1 What the challenge value is

The TXT value is not a secret. Anyone can read it with `dig`. It is derived from the challenge token and a key belonging to your ACME account, so someone who sees it still cannot obtain a certificate without your account key. That key stays in your client. AcmeAlias never sees it.

### 10.2 What AcmeAlias can and cannot do

- It cannot change your DNS zone. It has no token for it.
- It cannot read private keys, because it never receives them.
- Because the CNAME delegates the challenge name to it, it could in principle ask a CA for a certificate for that name using its own ACME account. This is true of every hosted DNS-01 responder.

### 10.3 CAA records: the control that bounds that risk

Pin issuance to your own ACME account. Publish both tags, because a present `issuewild` governs wildcard issuance instead of `issue`:

```
example.com.  300  IN  CAA  0 issue     "letsencrypt.org; accounturi=YOUR-ACME-ACCOUNT-URL"
example.com.  300  IN  CAA  0 issuewild "letsencrypt.org; accounturi=YOUR-ACME-ACCOUNT-URL"
```

Put it at the registrable name; it covers every host below. With Traefik, find the account URL with `jq -r '.[].Account.Registration.uri' acme.json`. Without CAA, certificates still issue normally, but more parties than you intended could request one.

### 10.4 API keys

- Keys carry grants, not a role. A staging key cannot touch production if no grant allows it.
- Keys can be limited by address range and by expiry.
- The secret is shown once.
- Every challenge is logged: who published, whether a CA came for it, from where, and whether validation completed.

A DNS provider token can change every record you own. An AcmeAlias key can publish one kind of record at names it was granted.

## 11. Self-hosting options

It could not be confirmed from the website that AcmeAlias is available as open source. Two routes exist:

- **acme-dns** (github.com/joohoi/acme-dns) is open source, small and well known. You run a DNS server on port 53 and a registration API. It has no console and no per-key grants.
- **The local stack in section 12**, if you have its source. It is a larger system with accounts, roles, an audit log and a console.

For either route you need a server with a public IP, port 53 open on UDP and TCP, a zone delegated to it with an NS record at the registrar, and a glue A record for the name server. On Ubuntu, `systemd-resolved` may already use port 53 and must be freed first.

## 12. The local demo stack

The walkthrough describes a stack run with Docker, started from a project folder with `./scripts/dev.sh`.

| Container | Role |
|---|---|
| api | Go service: DNS server plus HTTP API |
| postgres | Accounts, projects, domains, keys, challenges, audit log |
| authentik (server, worker, redis) | OIDC identity provider |
| traefik | Internal proxy for console.localhost and similar names |
| web-console, web-admin | Customer interface and staff interface |
| coredns | Fake internet, authoritative for example.com in the demo |
| pebble | Test CA without rate limits |
| traefik-lb, whoami | Stock Traefik client used as proof |
| mailpit, www | Fake mailbox and marketing site |

Accounts and permissions: login only through authentik, no local passwords. Identity provider groups grant nothing and are only logged. Rights come from an AcmeAlias account (personal or team) with roles ADMIN, CONFIG_ADMIN, KEY_ROTATION and READ_ONLY, plus editable grants of the form object, action, scope.

### Demo versus production

| | Demo | Production |
|---|---|---|
| Address | Local IP | Static public IPv4 and IPv6 |
| DNS | CoreDNS on ports 8053 and 8153 | Authoritative server on 53 UDP and TCP |
| Zone | dev.acmeservice.internal | Delegated zone with NS and glue |
| CA | Pebble | Let’s Encrypt |
| Names | *.localhost | console.<domain>, api.<domain> |
| Identity | Bundled authentik, dev passwords | Existing or provided authentik |
| TLS | Plain HTTP internally | Reverse proxy with certificates |
| Secrets | Fixed dev values | `.env` with 0600, pinned image |

## 13. Operations

- Everything is served on one HTTP port, `:8080`, split by path: `/present`, `/cleanup`, `/acme/httpreq/**` (challenge API), `/api/v1/**` (management), `/api/admin/**` (staff), `/healthz`, `/readyz`, `/metrics`, and the consoles on `/*`.
- The reverse proxy must block `/metrics` and `/api/admin/`.
- Set `ACME_TRUSTED_PROXY_CIDRS` so the `X-Forwarded-For` header is trusted only from your proxy. Without it, anyone could spoof an allowed IP.
- PostgreSQL is the source of truth. The in-memory DNS view updates on every write and reloads every 30 seconds.
- Migrations run automatically at startup under a lock, before ports open.
- A restart during an issuance is safe because challenge values are in the database.
- Back up with `pg_dump`.
- Statistics count published values and issuance attempts separately: a wildcard certificate is two values but one issuance.

## 14. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| CA says no TXT found | CNAME missing, mistyped or not propagated | Check with `dig +short _acme-challenge.<name> CNAME` |
| Wildcard fails, plain name works | Port 53 TCP blocked, or CAA lacks `issuewild` | Open TCP 53; add the `issuewild` record |
| Client tries to register an account | Credentials file placed after first run | Put the file in place first, then retry |
| Key rejected from the right server | IP range mismatch behind a proxy | Check the key’s range and `ACME_TRUSTED_PROXY_CIDRS` |
| Key rejected suddenly | Key expired | Rotate the key |
| Value still visible later | Cleanup not called | Check client logs for the `/cleanup` call |
| Issuance refused | CAA names another account | Fix `accounturi` |
| Rate limit errors | Repeated test requests | Use the staging CA |

## 15. FAQ

**Is a CNAME needed for every domain?** Yes, one per challenge name. A wildcard and its apex share one.

**Who keeps the challenge secret?** Let’s Encrypt generates it, the client passes it on, AcmeAlias stores it for minutes. It is not truly secret, see section 10.1.

**Does Traefik talk to AcmeAlias directly?** Yes, over HTTPS with the httpreq provider, using the small API key.

**Does AcmeAlias see my certificate?** No. It only answers DNS.

**Do I need the `whoami` app?** No. It is a test service. The certificate request is made by the entrypoint or router configuration, not by the app.

## 16. Glossary

- **ACME**: the protocol clients use to get certificates automatically.
- **DNS-01**: the challenge that proves control by publishing a TXT record.
- **TXT record**: a DNS record holding text, here the challenge value.
- **CNAME**: a DNS record that says to ask another name instead.
- **CAA**: a DNS record naming which CAs and accounts may issue for a domain.
- **Glue record**: an A record that lets a name server inside its own delegated zone be found.
- **Wildcard**: a certificate for `*.example.com`.
