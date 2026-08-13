<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'arp_scanner' => [
        // SSH credentials for the Windows host that runs arp -a natively.
        // The host IP is auto-detected from /etc/resolv.conf in WSL unless
        // ARP_SCANNER_SSH_HOST is explicitly set as an optional override.
        // Credentials are optional — if unset, SshArpFetcher falls back to
        // COMPUTER_PASSWORDS with the default username "IT ADMIN".
        // All values are trimmed so accidental leading/trailing spaces or
        // surrounding quotes copied from another machine's .env don't break SSH.
        'ssh_host' => env('ARP_SCANNER_SSH_HOST') !== null ? trim(env('ARP_SCANNER_SSH_HOST')) : null,
        'ssh_username' => env('ARP_SCANNER_SSH_USERNAME') !== null ? trim(env('ARP_SCANNER_SSH_USERNAME'), " \t\n\r\0\x0B\"'") : null,
        'ssh_password' => env('ARP_SCANNER_SSH_PASSWORD') !== null ? trim(env('ARP_SCANNER_SSH_PASSWORD'), " \t\n\r\0\x0B\"'") : null,
        'main_ip' => env('ARP_SCANNER_MAIN_IP') !== null ? trim(env('ARP_SCANNER_MAIN_IP')) : (env('ARP_SCANNER_SSH_HOST') !== null ? trim(env('ARP_SCANNER_SSH_HOST')) : null),
        // HTTP scanner service (preferred, avoids SSH). The scanner app runs on
        // the Windows host and exposes an /arp endpoint. Falls back to SSH when
        // the endpoint is unreachable.
        'http_url' => env('ARP_SCANNER_URL', 'http://host.docker.internal:8787'),
        'http_timeout' => (int) env('ARP_SCANNER_HTTP_TIMEOUT', 3),
        'http_token' => env('ARP_SCANNER_TOKEN') !== null ? trim(env('ARP_SCANNER_TOKEN')) : null,
        'disable_http' => (bool) env('ARP_SCANNER_DISABLE_HTTP', false),
        // Comma-separated routed subnet prefixes (e.g. "192.168.10") that are
        // reachable from the Windows host but NOT directly connected, so they
        // never appear in its ARP table. These are actively discovered via a
        // ping sweep + NetBIOS MAC resolution instead of arp -a. Empty by
        // default so this stays inert unless explicitly configured.
        'routed_subnets' => env('ARP_SCANNER_ROUTED_SUBNETS', ''),
        // SSH exec timeout (seconds) for the routed-subnet sweep. A full /24
        // (0..255) sweep with time-bounded probes takes minutes, so this must
        // comfortably exceed the sweep duration (defaults to 1800s).
        'routed_timeout' => (int) env('ARP_SCANNER_ROUTED_TIMEOUT', 1800),
        // Upper bound of the routed-subnet sweep (hosts 0..N). Use a small
        // value (e.g. 10) for quick verification; 255 for a full /24.
        'routed_max_host' => (int) env('ARP_SCANNER_ROUTED_MAX_HOST', 255),
    ],

    'computer_scan' => [
        'username' => env('ARP_SCANNER_SSH_USERNAME'),
        'password' => env('ARP_SCANNER_SSH_PASSWORD'),

    ],

];
