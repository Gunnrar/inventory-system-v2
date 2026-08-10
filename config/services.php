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
        // The host IP is auto-detected from /etc/resolv.conf in WSL.
        // Credentials are optional — if unset, SshArpFetcher falls back to
        // COMPUTER_PASSWORDS with the default username "IT ADMIN".
        'ssh_host' => env('ARP_SCANNER_SSH_HOST'),
        'ssh_username' => env('ARP_SCANNER_SSH_USERNAME'),
        'ssh_password' => env('ARP_SCANNER_SSH_PASSWORD'),
        'main_ip' => env('ARP_SCANNER_MAIN_IP') !== null ? trim(env('ARP_SCANNER_MAIN_IP')) : (env('ARP_SCANNER_SSH_HOST') !== null ? trim(env('ARP_SCANNER_SSH_HOST')) : null),
    ],

    'computer_scan' => [
        'username' => env('ARP_SCANNER_SSH_USERNAME'),
        'password' => env('ARP_SCANNER_SSH_PASSWORD'),

    ],

];
