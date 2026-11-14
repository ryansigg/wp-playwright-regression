<?php
/**
 * Plugin Name: Demo CTA
 * Description: Demo plugin for wp-playwright-regression. Version 2.0.0 is a deliberately careless update, the kind the suite exists to catch: it renames the shortcode, "cleans up" the subtitle field, and changes the notice block's saved markup.
 * Version:     2.0.0
 * License:     MIT
 */

defined( 'ABSPATH' ) || exit;

// Breaking change 1: the shortcode was renamed. Existing [demo_cta] tags now print as raw text.
add_shortcode(
	'demo_button',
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

		// Breaking change 2: a one-time "legacy field cleanup" that deletes saved data.
		if ( get_option( 'demo_cta_db_version' ) !== '2.0.0' ) {
			delete_post_meta_by_key( 'subtitle' );
			update_option( 'demo_cta_db_version', '2.0.0' );
		}

		wp_register_script(
			'demo-notice-block',
			plugins_url( 'notice-block.js', __FILE__ ),
			array( 'wp-blocks', 'wp-element', 'wp-block-editor' ),
			'2.0.0',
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
