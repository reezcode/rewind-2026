# ─── Stage 1: Build ───────────────────────────────────────────────────────────
FROM node:26.15.1-alpine3.25 AS builder

WORKDIR /app

# Manifest dulu, supaya lapisan dependensi bisa dipakai ulang
COPY package.json package-lock.json .npmrc ./

# Versi dan sidik tiap paket dikunci di package-lock.json; skrip instalasi dimatikan lewat .npmrc
RUN npm ci

COPY bangun.mjs ./
COPY web ./web
COPY kartu ./kartu

RUN node bangun.mjs kartu dist

# ─── Stage 2: Kerangka API ────────────────────────────────────────────────────
# Cuma Node, pustaka C yang ia butuhkan, dan empat berkas kode.
# Tidak ada shell, npm, atau pengelola paket di hasil akhirnya.
FROM node:26.15.1-alpine3.25 AS kerangka

COPY api /akar/app

RUN set -eu; \
    for f in /usr/local/bin/node $(ldd /usr/local/bin/node | grep -o '/[^ )]*' | sort -u); do \
      mkdir -p "/akar$(dirname "$f")"; cp -L "$f" "/akar$f"; \
    done; \
    chmod -R a=rX /akar/app; \
    mkdir -p /wadah/isi /wadah/rahasia; \
    chmod 755 /wadah /wadah/isi; chmod 700 /wadah/rahasia; \
    chroot /akar /usr/local/bin/node --version

# ─── Stage 3: API panel admin ─────────────────────────────────────────────────
FROM scratch AS api

COPY --from=kerangka /akar /
COPY --from=kerangka --chown=10001:10001 /wadah /data

ENV NODE_ENV=production DATA=/data
USER 10001:10001
EXPOSE 8081

# Izin Node dibatasi lagi: hanya boleh membaca /app dan /data, menulis ke /data,
# dan tidak bisa menjalankan program lain
ENTRYPOINT ["/usr/local/bin/node", "--permission", "--allow-net", "--allow-fs-read=/app/*", "--allow-fs-read=/data/*", "--allow-fs-write=/data/*", "--disable-proto=delete", "--disable-warning=ExperimentalWarning", "--max-old-space-size=112", "/app/utama.mjs"]

# ─── Stage 4: Serve ───────────────────────────────────────────────────────────
FROM nginx:1.30.9-alpine-slim AS web

RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d /docker-entrypoint.d

COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist /usr/share/nginx/html

# Titik pasang volume; pemiliknya API, nginx cuma membaca
COPY --from=kerangka --chown=10001:10001 /wadah/isi /isi

USER 101:101
EXPOSE 8080

# Skrip entrypoint bawaan dilewati: konfigurasinya sudah final dan filesystem-nya hanya-baca
ENTRYPOINT []
CMD ["nginx", "-g", "daemon off;"]
