FROM php:8.4-cli-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git \
        unzip \
        curl \
        libzip-dev \
        libicu-dev \
        default-mysql-client \
    && docker-php-ext-install -j$(nproc) pdo_mysql zip intl pcntl bcmath \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY docker/entrypoint-app.sh /usr/local/bin/entrypoint-app.sh
RUN chmod +x /usr/local/bin/entrypoint-app.sh

EXPOSE 8000

ENTRYPOINT ["entrypoint-app.sh"]
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
