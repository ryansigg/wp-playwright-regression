<?php
/**
 * Seeds the demo site. Run with WP-CLI:  wp eval-file demo/seed.php
 * Safe to run twice: it exits if the demo content already exists.
 */

if ( ! defined( 'WP_CLI' ) ) {
	exit( "Run this with: wp eval-file demo/seed.php\n" );
}

if ( get_page_by_path( 'about' ) ) {
	WP_CLI::success( 'Demo content already exists.' );
	return;
}

require_once ABSPATH . 'wp-admin/includes/plugin.php';
require_once ABSPATH . 'wp-admin/includes/image.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/media.php';

activate_plugin( 'demo-cta/demo-cta.php' );
update_option( 'blogname', 'Regression Demo' );
global $wp_rewrite;
$wp_rewrite->set_permalink_structure( '/%postname%/' );
$wp_rewrite->flush_rules( false );

// A generated image, so the demo needs no binary files in the repo.
$upload = wp_upload_dir();
$file   = trailingslashit( $upload['path'] ) . 'demo-hero.png';
$img    = imagecreatetruecolor( 1200, 600 );
for ( $y = 0; $y < 600; $y++ ) {
	$c = imagecolorallocate( $img, 20 + intdiv( $y, 6 ), 60 + intdiv( $y, 8 ), 110 + intdiv( $y, 5 ) );
	imageline( $img, 0, $y, 1199, $y, $c );
}
imagepng( $img, $file );
imagedestroy( $img );
$image_id = wp_insert_attachment(
	array( 'post_mime_type' => 'image/png', 'post_title' => 'Demo hero', 'post_status' => 'inherit' ),
	$file
);
wp_update_attachment_metadata( $image_id, wp_generate_attachment_metadata( $image_id, $file ) );
update_post_meta( $image_id, '_wp_attachment_image_alt', 'Blue gradient banner' );
$image_url = wp_get_attachment_url( $image_id );

$home = <<<HTML
<!-- wp:heading {"level":1} -->
<h1 class="wp-block-heading">Welcome to Regression Demo</h1>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>A small site used to show what the regression suite checks before and after an update.</p>
<!-- /wp:paragraph -->

<!-- wp:image {"id":{$image_id},"sizeSlug":"large"} -->
<figure class="wp-block-image size-large"><img src="{$image_url}" alt="Blue gradient banner" class="wp-image-{$image_id}"/></figure>
<!-- /wp:image -->

<!-- wp:demo/notice {"text":"Office closed Friday for the holiday."} -->
<div class="wp-block-demo-notice demo-notice">Office closed Friday for the holiday.</div>
<!-- /wp:demo/notice -->

<!-- wp:columns -->
<div class="wp-block-columns"><!-- wp:column -->
<div class="wp-block-column"><!-- wp:heading {"level":2} -->
<h2 class="wp-block-heading">What we do</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Planning, workshops and coaching for growing teams.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:column -->

<!-- wp:column -->
<div class="wp-block-column"><!-- wp:heading {"level":2} -->
<h2 class="wp-block-heading">Who we help</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Nonprofits, schools and small businesses.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="/contact/">Contact us</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->
HTML;

$about = <<<HTML
<!-- wp:heading -->
<h2 class="wp-block-heading">Our team</h2>
<!-- /wp:heading -->

<!-- wp:list -->
<ul class="wp-block-list"><!-- wp:list-item -->
<li>Jordan, planning lead</li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li>Sam, workshop facilitator</li>
<!-- /wp:list-item --></ul>
<!-- /wp:list -->

<!-- wp:shortcode -->
[demo_cta]
<!-- /wp:shortcode -->
HTML;

$contact = <<<HTML
<!-- wp:heading -->
<h2 class="wp-block-heading">Get in touch</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Email hello@example.test and we will reply within two business days.</p>
<!-- /wp:paragraph -->
HTML;

$home_id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Home', 'post_name' => 'home', 'post_content' => $home ) );
$about_id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'About', 'post_name' => 'about', 'post_content' => $about ) );
wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Contact', 'post_name' => 'contact', 'post_content' => $contact ) );
$blog_id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Blog', 'post_name' => 'blog' ) );
update_post_meta( $about_id, 'subtitle', 'A small team that has been helping since day one' );

// A real menu. Without one, the theme falls back to a page list that nests <ul> in <ul>,
// which the accessibility scan reports as a serious "list" violation.
wp_insert_post(
	array(
		'post_type'    => 'wp_navigation',
		'post_status'  => 'publish',
		'post_title'   => 'Main menu',
		'post_content' => implode(
			"\n",
			array(
				'<!-- wp:navigation-link {"label":"About","url":"/about/","kind":"custom"} /-->',
				'<!-- wp:navigation-link {"label":"Blog","url":"/blog/","kind":"custom"} /-->',
				'<!-- wp:navigation-link {"label":"Contact","url":"/contact/","kind":"custom"} /-->',
			)
		),
	)
);

update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $home_id );
update_option( 'page_for_posts', $blog_id );

$news = wp_insert_term( 'News', 'category' );
$posts = array(
	'Spring schedule'      => 'Our spring workshop schedule is now posted.',
	'New planning toolkit' => 'We published a free planning toolkit for small teams.',
	'Welcome, Sam'         => 'Sam joins us as a workshop facilitator.',
);
$i = 0;
foreach ( $posts as $title => $text ) {
	wp_insert_post(
		array(
			'post_type'     => 'post',
			'post_status'   => 'publish',
			'post_title'    => $title,
			'post_date'     => gmdate( 'Y-m-d H:i:s', strtotime( '2026-03-01 +' . ( $i++ ) . ' weeks' ) ),
			'post_category' => array( $news['term_id'] ),
			'post_content'  => "<!-- wp:paragraph -->\n<p>{$text}</p>\n<!-- /wp:paragraph -->",
		)
	);
}
wp_delete_post( 1, true ); // "Hello world!"
wp_delete_post( 2, true ); // "Sample Page"

WP_CLI::success( 'Demo content created.' );
