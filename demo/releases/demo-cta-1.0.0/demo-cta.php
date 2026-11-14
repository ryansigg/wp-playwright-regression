<?php
/**
 * Plugin Name: Demo CTA
 * Description: Demo plugin for wp-playwright-regression. Version 1.0.0 is the "before" state: a [demo_cta] shortcode, a demo/notice block and a "subtitle" page field.
 * Version:     1.0.0
 * License:     MIT
 */

defined( 'ABSPATH' ) || exit;

add_shortcode(
	'demo_cta',
	function ( $atts ) {
		$atts = shortcode_atts( array( 'label' => 'Book a call', 'href' => '/contact/' ), $atts );
		return sprintf( '<a class="demo-cta" href="%s">%s</a>', esc_url( $atts['href'] ), esc_html( $atts['label'] ) );
	}
);

add_action(
	'init',
	function () {
		register_post_meta(
			'page',
			'subtitle',
			array(
				'type'         => 'string',
				'single'       => true,
				'show_in_rest' => true,
			)
		);

		wp_register_script(
			'demo-notice-block',
			plugins_url( 'notice-block.js', __FILE__ ),
			array( 'wp-blocks', 'wp-element', 'wp-block-editor' ),
			'1.0.0',
			true
		);
		register_block_type(
			'demo/notice',
			array(
				'api_version'   => 3,
				'title'         => 'Notice',
				'category'      => 'text',
				'editor_script' => 'demo-notice-block',
				'attributes'    => array( 'text' => array( 'type' => 'string', 'default' => '' ) ),
			)
		);
	}
);
