FROM node:20-alpine AS frontend
WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
ENV VITE_ENABLE_MOCKS=true
RUN npm run build

FROM php:8.2-apache
RUN docker-php-ext-install pdo_mysql \
    && a2enmod rewrite \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/web/apache.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html
COPY api ./api
COPY config ./config
COPY models ./models
COPY panen ./panen
COPY cek_koneksi.php ./
COPY --from=frontend /app/dist/ ./

EXPOSE 80
