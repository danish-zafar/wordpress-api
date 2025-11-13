<?php
/**
 * Plugin Name: Zyne API Proxy
 * Description: Custom REST API proxy for Elementor site (fetches address data).
 * Version: 1.0
 * Author: Danish Zafar
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit; // Exit if accessed directly
}

// Register REST API route
add_action('rest_api_init', function () {
    register_rest_route('zyne/v1', '/search', [
        'methods'  => 'POST',
        'callback' => 'zyne_search_callback',
        'permission_callback' => '__return_true',
    ]);
});

// REST API callback
function zyne_search_callback( WP_REST_Request $request ) {
    $body = $request->get_json_params();
    $filter = isset($body['filter']) ? sanitize_text_field($body['filter']) : '';

    if ( empty($filter) ) {
        return new WP_REST_Response([
            'status' => false,
            'response' => [],
            'error' => 'Filter is empty'
        ], 400);
    }

    $api_url = 'https://newstagapis.taxcutter.us/api/v1/getAddressesv2';
    $args = [
        'headers' => ['Content-Type' => 'application/json'],
        'body'    => wp_json_encode(['filter' => $filter]),
        'timeout' => 15,
    ];

    $response = wp_remote_post($api_url, $args);

    if ( is_wp_error($response) ) {
        return new WP_REST_Response([
            'status' => false,
            'response' => [],
            'error' => $response->get_error_message()
        ], 500);
    }

    $body = wp_remote_retrieve_body($response);
    $code = wp_remote_retrieve_response_code($response);

    return new WP_REST_Response(json_decode($body, true), $code);
}

// Enqueue JS & CSS for front-end (single declaration)
add_action('wp_enqueue_scripts', 'zyne_enqueue_scripts');
function zyne_enqueue_scripts() {

    // Enqueue JS
    wp_enqueue_script(
        'zyne-search',
        plugin_dir_url(__FILE__) . 'zyne-search.js',
        ['jquery'],
        '1.0',
        true
    );

    // Pass PHP variables to JS
    wp_localize_script('zyne-search', 'ZyneApi', [
        'endpoint' => rest_url('zyne/v1/search'),
        'nonce'    => wp_create_nonce('wp_rest'),
        'siteUrl'  => get_site_url(),
    ]);

    // Enqueue CSS
    wp_enqueue_style(
        'zyne-style',
        plugin_dir_url(__FILE__) . 'zyne-style.css',
        [],
        '1.0'
    );
}
