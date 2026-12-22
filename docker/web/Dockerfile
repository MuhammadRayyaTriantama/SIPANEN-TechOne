# Container WEB SERVER SIPANEN
# Dibangun dalam 2 tahap (multi-stage build):
#   Tahap 1 (node)       : mem-build frontend React menjadi file statis (HTML, CSS, JS)
#   Tahap 2 (php-apache) : web server Apache + PHP 8.2 yang melayani hasil build dan API PHP
# Build dijalankan dari folder utama proyek:
#   docker build -f docker/web/Dockerfile -t sipanen-web .

# ---------- Tahap 1: build frontend React ----------
FROM node:20-alpine AS frontend
WORKDIR /app

# Salin daftar paket dulu agar langkah npm ci bisa memakai cache Docker
COPY web/package.json web/package-lock.json ./
RUN npm ci

# Salin seluruh kode frontend, lalu build
COPY web/ ./
# Data simulasi tetap aktif untuk halaman yang belum punya endpoint asli
ENV VITE_ENABLE_MOCKS=true
RUN npm run build

# ---------- Tahap 2: web server Apache + PHP ----------
FROM php:8.2-apache

# Ekstensi PDO MySQL untuk koneksi ke container database,
# dan mod_rewrite untuk router API (api/v1/.htaccess)
RUN docker-php-ext-install pdo_mysql && a2enmod rewrite

# Konfigurasi virtual host Apache
COPY docker/web/apache.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Backend PHP
COPY api ./api
COPY config ./config
COPY models ./models
COPY panen ./panen
COPY cek_koneksi.php ./

# Hasil build frontend dari tahap 1
COPY --from=frontend /app/dist/ ./

# Apache di dalam container mendengarkan port 80
EXPOSE 80
