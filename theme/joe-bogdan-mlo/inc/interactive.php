<?php
/**
 * Interactive homepage components: loan path finder, North Texas service
 * map and the program ticker. Everything renders as plain, crawlable HTML;
 * assets/js/main.js layers the interaction on top.
 */

defined( 'ABSPATH' ) || exit;

/**
 * [jb_pathfinder] - three quick questions that point a visitor to the loan
 * programs worth discussing. Educational only: no rates, no approval claims.
 */
add_shortcode( 'jb_pathfinder', function ( $atts ) {
	$a = shortcode_atts( array(
		'eyebrow' => 'Loan Path Finder',
		'title'   => 'Find Your Starting Point in Three Taps.',
		'lede'    => 'Answer three quick questions and see which programs are worth a conversation. No contact details, no credit pull.',
		'tone'    => 'white',
	), $atts );

	$programs = array(
		'purchase'     => array( 'Home Purchase Financing', 'Conventional and FHA options for first-time and move-up buyers, including ways to buy before you sell.', '/loan-programs/home-purchase/' ),
		'fha'          => array( 'FHA Home Loans', 'Flexible credit guidelines that often help first-time buyers get started.', '/loan-programs/home-purchase/' ),
		'va'           => array( 'VA Home Loans', 'A benefit earned through service, for eligible veterans, service members and surviving spouses.', '/loan-programs/home-purchase/' ),
		'jumbo'        => array( 'Jumbo & Luxury Financing', 'For homes above conforming limits, ranches, acreage and second homes.', '/loan-programs/jumbo-luxury-financing/' ),
		'self'         => array( 'Self-Employed Programs', 'Bank-statement, 1099 and asset-based options when tax returns understate your income.', '/loan-programs/self-employed-business-owners/' ),
		'construction' => array( 'One-Time-Close Construction', 'Finance the lot, the build and the permanent mortgage with a single closing.', '/loan-programs/construction-loans/' ),
		'fhava_build'  => array( 'FHA & VA Construction Loans', 'One-time-close construction for an eligible primary residence.', '/loan-programs/fha-va-construction-loans/' ),
		'land'         => array( 'Lot & Land Loans', 'Buy the lot or acreage now and plan the build for later.', '/loan-programs/lot-land-loans/' ),
		'refinance'    => array( 'Refinance & Home Equity', 'Lower a payment, shorten a term, drop mortgage insurance or take cash out under Texas rules.', '/loan-programs/refinance/' ),
		'dscr'         => array( 'DSCR & Investor Loans', 'Qualify on the property’s rental income, for single-family through four units.', '/loan-programs/investment-property/' ),
	);
	foreach ( $programs as $k => $p ) {
		$programs[ $k ][2] = home_url( $p[2] );
	}
	$next = array(
		'buy'    => array( 'Discover your buying power', home_url( '/get-pre-approved/' ) ),
		'build'  => array( 'Share your build plans', home_url( '/loan-programs/construction-loans/#construction-scenario' ) ),
		'refi'   => array( 'Request a refinance analysis', home_url( '/loan-programs/refinance/#refinance-analysis' ) ),
		'invest' => array( 'Send an investor scenario', home_url( '/loan-programs/investment-property/#investor-scenario' ) ),
	);

	$questions = array(
		array(
			'name'    => 'goal',
			'label'   => 'What are you planning?',
			'options' => array(
				array( 'buy', 'Buy a home', 'home' ),
				array( 'build', 'Build a home', 'building' ),
				array( 'refi', 'Refinance or use equity', 'refresh' ),
				array( 'invest', 'Buy a rental property', 'key' ),
			),
		),
		array(
			'name'    => 'income',
			'label'   => 'How is most of your income paid?',
			'options' => array(
				array( 'w2', 'Salary or hourly (W-2)', 'briefcase' ),
				array( 'self', 'I own a business or earn 1099', 'chart' ),
				array( 'assets', 'Mostly investments or retirement', 'diamond' ),
			),
		),
		array(
			'name'    => 'extra',
			'label'   => 'Which of these fits best?',
			'options' => array(
				array( 'first', 'This is my first home', 'home' ),
				array( 'veteran', 'I have served in the military', 'shield' ),
				array( 'luxury', 'High-value home, ranch or acreage', 'diamond' ),
				array( 'none', 'None of these', 'check' ),
			),
		),
	);

	$data = array( 'programs' => $programs, 'next' => $next );
	$id   = 'pathfinder';
	ob_start();
	?>
	<section class="section section-<?php echo esc_attr( $a['tone'] ); ?> pathfinder-section" id="<?php echo esc_attr( $id ); ?>">
		<div class="wrap pathfinder-layout">
			<div class="pathfinder-copy" data-reveal>
				<p class="eyebrow"><?php echo esc_html( $a['eyebrow'] ); ?></p>
				<h2 class="section-title"><?php echo esc_html( $a['title'] ); ?></h2>
				<p class="section-lede"><?php echo esc_html( $a['lede'] ); ?></p>
				<ul class="pathfinder-points">
					<li><?php echo jb_icon( 'clock' ); ?> About 20 seconds</li>
					<li><?php echo jb_icon( 'shield' ); ?> Nothing is stored or sent</li>
					<li><?php echo jb_icon( 'users' ); ?> Then talk it through with Joseph</li>
				</ul>
			</div>
			<div class="pathfinder" data-pathfinder data-reveal>
				<script type="application/json" class="pathfinder-data"><?php echo wp_json_encode( $data ); ?></script>
				<div class="pathfinder-head">
					<span class="pathfinder-step-label" aria-live="polite">Question <b data-pf-num>1</b> of 3</span>
					<span class="pathfinder-meter" aria-hidden="true"><span data-pf-meter></span></span>
				</div>
				<form class="pathfinder-form" action="<?php echo esc_url( home_url( '/loan-programs/' ) ); ?>" method="get">
					<?php foreach ( $questions as $qi => $q ) : ?>
						<fieldset class="pathfinder-q" data-pf-q="<?php echo (int) $qi; ?>">
							<legend class="pathfinder-legend"><?php echo esc_html( $q['label'] ); ?></legend>
							<div class="pathfinder-options">
								<?php foreach ( $q['options'] as $opt ) : ?>
									<label class="pf-option">
										<input type="radio" name="<?php echo esc_attr( $q['name'] ); ?>" value="<?php echo esc_attr( $opt[0] ); ?>">
										<span class="pf-option-card"><?php echo jb_icon( $opt[2] ); ?><span><?php echo esc_html( $opt[1] ); ?></span></span>
									</label>
								<?php endforeach; ?>
							</div>
						</fieldset>
					<?php endforeach; ?>
					<noscript><button class="btn btn-gold" type="submit">See loan programs</button></noscript>
				</form>
				<div class="pathfinder-result" data-pf-result hidden tabindex="-1">
					<p class="pathfinder-result-label">Worth a conversation</p>
					<ol class="pathfinder-list" data-pf-list></ol>
					<div class="btn-row">
						<a class="btn btn-gold" data-pf-next href="<?php echo esc_url( home_url( '/get-pre-approved/' ) ); ?>">Discover your buying power <?php echo jb_icon( 'arrow' ); ?></a>
						<button type="button" class="btn btn-ghost" data-pf-restart>Start over</button>
					</div>
					<p class="fine-print">Educational guide only, not a loan offer. Program fit depends on credit approval, underwriting, property and eligibility.</p>
				</div>
				<button type="button" class="pathfinder-back" data-pf-back hidden><?php echo jb_icon( 'arrow' ); ?> Back</button>
			</div>
		</div>
	</section>
	<?php
	return ob_get_clean();
} );

/**
 * Approximate city coordinates (lat, lng) for the service map.
 */
function jb_city_coords() {
	return array(
		'dallas'       => array( 32.7767, -96.7970 ),
		'fort worth'   => array( 32.7555, -97.3308 ),
		'flower mound' => array( 33.0146, -97.0970 ),
		'southlake'    => array( 32.9412, -97.1342 ),
		'plano'        => array( 33.0198, -96.6989 ),
		'frisco'       => array( 33.1507, -96.8236 ),
		'mckinney'     => array( 33.1972, -96.6398 ),
		'denton'       => array( 33.2148, -97.1331 ),
		'argyle'       => array( 33.1218, -97.1836 ),
		'granbury'     => array( 32.4421, -97.7942 ),
		'arlington'    => array( 32.7357, -97.1081 ),
		'irving'       => array( 32.8140, -96.9489 ),
		'grapevine'    => array( 32.9343, -97.0781 ),
		'keller'       => array( 32.9346, -97.2292 ),
		'coppell'      => array( 32.9546, -97.0150 ),
		'lewisville'   => array( 33.0462, -96.9942 ),
		'prosper'      => array( 33.2362, -96.8011 ),
		'allen'        => array( 33.1032, -96.6706 ),
		'colleyville'  => array( 32.8810, -97.1550 ),
		'highland village' => array( 33.0918, -97.0467 ),
		'weatherford'  => array( 32.7593, -97.7973 ),
	);
}

/**
 * [jb_service_area] - interactive North Texas map built from the
 * "Service area" setting. Distances are drawn to scale from the office.
 */
add_shortcode( 'jb_service_area', function ( $atts ) {
	$a = shortcode_atts( array(
		'eyebrow' => 'Serving North Texas',
		'title'   => 'Local Office. Every Corner of DFW.',
		'lede'    => 'Joseph works from Flower Mound and helps buyers, builders and investors across Dallas-Fort Worth and the surrounding counties. Pick a city to see where it sits.',
	), $atts );

	$coords = jb_city_coords();
	$cities = array_values( array_filter( array_map( 'trim', explode( ',', jb_opt( 'service_area' ) ) ) ) );
	$home   = strtolower( jb_opt( 'city' ) );
	if ( ! isset( $coords[ $home ] ) ) {
		$home = 'flower mound';
	}

	// Equirectangular projection; 1 degree of latitude ≈ 69 miles.
	$lat0 = 33.42;
	$lng0 = -97.98;
	$ppm  = 7.4; // pixels per mile.
	$kx   = 69 * cos( deg2rad( 32.9 ) ) * $ppm;
	$ky   = 69 * $ppm;
	$proj = function ( $c ) use ( $lat0, $lng0, $kx, $ky ) {
		return array( round( ( $c[1] - $lng0 ) * $kx, 1 ), round( ( $lat0 - $c[0] ) * $ky, 1 ) );
	};
	$origin = $proj( $coords[ $home ] );

	$points = array();
	foreach ( $cities as $name ) {
		$key = strtolower( $name );
		if ( isset( $coords[ $key ] ) ) {
			list( $x, $y )   = $proj( $coords[ $key ] );
			$miles           = (int) round( sqrt( pow( $x - $origin[0], 2 ) + pow( $y - $origin[1], 2 ) ) / $ppm );
			$points[ $key ] = array( 'name' => $name, 'x' => $x, 'y' => $y, 'miles' => $miles, 'home' => $key === $home );
		}
	}

	ob_start();
	?>
	<section class="section section-navy service-area" id="service-area">
		<div class="wrap service-layout">
			<div class="service-copy" data-reveal>
				<p class="eyebrow"><?php echo esc_html( $a['eyebrow'] ); ?></p>
				<h2 class="section-title"><?php echo esc_html( $a['title'] ); ?></h2>
				<p class="section-lede"><?php echo esc_html( $a['lede'] ); ?></p>
				<ul class="city-chips" aria-label="Cities served">
					<?php foreach ( $cities as $name ) : ?>
						<?php $key = strtolower( $name ); ?>
						<li>
							<?php if ( isset( $points[ $key ] ) ) : ?>
								<button type="button" class="city-chip<?php echo $points[ $key ]['home'] ? ' is-home' : ''; ?>" data-city="<?php echo esc_attr( sanitize_title( $name ) ); ?>" aria-pressed="false">
									<?php echo esc_html( $name ); ?>
								</button>
							<?php else : ?>
								<span class="city-chip"><?php echo esc_html( $name ); ?></span>
							<?php endif; ?>
						</li>
					<?php endforeach; ?>
				</ul>
				<p class="service-readout" data-city-readout aria-live="polite">
					<?php echo jb_icon( 'pin' ); ?>
					<span>Office: <?php echo esc_html( jb_opt( 'street' ) ); ?>, <?php echo esc_html( jb_opt( 'city' ) ); ?>, TX</span>
				</p>
			</div>
			<figure class="service-map" data-reveal>
				<svg viewBox="0 0 640 560" role="img" aria-labelledby="service-map-title">
					<title id="service-map-title">Map of North Texas cities served from the <?php echo esc_html( jb_opt( 'city' ) ); ?> office</title>
					<defs>
						<pattern id="map-dots" width="16" height="16" patternUnits="userSpaceOnUse">
							<circle cx="2" cy="2" r="1.1" fill="currentColor" opacity=".22"/>
						</pattern>
						<radialGradient id="map-glow">
							<stop offset="0" stop-color="#d9bc84" stop-opacity=".35"/>
							<stop offset="1" stop-color="#d9bc84" stop-opacity="0"/>
						</radialGradient>
					</defs>
					<rect width="640" height="560" fill="url(#map-dots)"/>
					<circle cx="<?php echo esc_attr( $origin[0] ); ?>" cy="<?php echo esc_attr( $origin[1] ); ?>" r="190" fill="url(#map-glow)"/>
					<?php foreach ( array( 15, 30, 45 ) as $ring ) : ?>
						<circle class="map-ring" cx="<?php echo esc_attr( $origin[0] ); ?>" cy="<?php echo esc_attr( $origin[1] ); ?>" r="<?php echo esc_attr( $ring * $ppm ); ?>"/>
						<text class="map-ring-label" x="<?php echo esc_attr( round( $origin[0] - $ring * $ppm * 0.7071 - 6, 1 ) ); ?>" y="<?php echo esc_attr( round( $origin[1] + $ring * $ppm * 0.7071 + 14, 1 ) ); ?>" text-anchor="end"><?php echo (int) $ring; ?> mi</text>
					<?php endforeach; ?>
					<?php foreach ( $points as $pt ) : ?>
						<?php if ( ! $pt['home'] ) : ?>
							<line class="map-spoke" data-spoke="<?php echo esc_attr( sanitize_title( $pt['name'] ) ); ?>" x1="<?php echo esc_attr( $origin[0] ); ?>" y1="<?php echo esc_attr( $origin[1] ); ?>" x2="<?php echo esc_attr( $pt['x'] ); ?>" y2="<?php echo esc_attr( $pt['y'] ); ?>"/>
						<?php endif; ?>
					<?php endforeach; ?>
					<?php foreach ( $points as $pt ) : ?>
						<?php $right = $pt['x'] < 520; ?>
						<g class="map-city<?php echo $pt['home'] ? ' is-home' : ''; ?>" data-city="<?php echo esc_attr( sanitize_title( $pt['name'] ) ); ?>" data-miles="<?php echo (int) $pt['miles']; ?>" data-name="<?php echo esc_attr( $pt['name'] ); ?>" transform="translate(<?php echo esc_attr( $pt['x'] ); ?> <?php echo esc_attr( $pt['y'] ); ?>)">
							<?php if ( $pt['home'] ) : ?>
								<circle class="map-pulse" r="10"/>
							<?php endif; ?>
							<circle class="map-dot" r="<?php echo $pt['home'] ? 7 : 5; ?>"/>
							<text class="map-label" x="<?php echo $right ? 11 : -11; ?>" y="4" text-anchor="<?php echo $right ? 'start' : 'end'; ?>"><?php echo esc_html( $pt['name'] ); ?></text>
						</g>
					<?php endforeach; ?>
				</svg>
				<figcaption>Straight-line distances from the <?php echo esc_html( jb_opt( 'city' ) ); ?> office, approximate.</figcaption>
			</figure>
		</div>
	</section>
	<?php
	return ob_get_clean();
} );

/**
 * [jb_marquee] - slow ticker of the programs Joseph offers in Texas.
 */
add_shortcode( 'jb_marquee', function ( $atts ) {
	$a     = shortcode_atts( array( 'items' => 'Conventional|FHA|VA|Jumbo|One-Time-Close Construction|Lot & Land|Bank-Statement|1099 Income|Asset-Based|DSCR Investor|Cash-Out Refinance|Forward Commitments|Build-to-Rent' ), $atts );
	$items = array_filter( array_map( 'trim', explode( '|', $a['items'] ) ) );
	$list  = function ( $hidden ) use ( $items ) {
		$out = '<ul class="marquee-list"' . ( $hidden ? ' aria-hidden="true"' : '' ) . '>';
		foreach ( $items as $item ) {
			$out .= '<li>' . esc_html( $item ) . '</li>';
		}
		return $out . '</ul>';
	};
	return '<section class="marquee" aria-label="Loan programs offered in Texas"><div class="marquee-track">' . $list( false ) . $list( true ) . '</div></section>';
} );

/**
 * [jb_field_notes tone="navy|ivory"] - swipeable strip of real photos from
 * the Innovative Housing Showcase on the National Mall.
 */
add_shortcode( 'jb_field_notes', function ( $atts ) {
	$a = shortcode_atts( array(
		'eyebrow' => 'Field Notes',
		'title'   => 'Out Where New Homes Are Being Designed.',
		'lede'    => 'Joseph spent time at the Innovative Housing Showcase on the National Mall in Washington, D.C., walking new home designs and talking with the people who build, supply and finance them.',
		'tone'    => 'ivory',
		'bare'    => '',
		'skip'    => '',
	), $atts );
	$photos = array(
		array( 'field-showcase-entrance.webp', 'At the Innovative Housing Showcase', 'Joseph Bogdan talking with an exhibitor at the Innovative Housing Showcase in Washington, D.C.' ),
		array( 'field-showcase-kitchen.webp', 'Inside a showcase home, comparing notes on new construction', 'Joseph Bogdan in conversation inside a showcase home kitchen' ),
		array( 'field-plan-review.webp', 'Reviewing plans and specs with a builder', 'Joseph Bogdan reviewing plans with a builder inside a showcase home' ),
		array( 'field-building-products.webp', 'Meeting building-product manufacturers', 'Joseph Bogdan with building-product representatives at the showcase' ),
		array( 'field-exhibitor-booth.webp', 'Visiting exhibitors working on new ways to build', 'Joseph Bogdan visiting an exhibitor booth at the showcase' ),
		array( 'photo-joseph-national-mall.webp', 'On the National Mall, with the U.S. Capitol behind him', 'Joseph Bogdan on the National Mall with the U.S. Capitol in the background' ),
	);
	if ( $a['skip'] ) {
		$skip   = array_map( 'trim', explode( ',', $a['skip'] ) );
		$photos = array_values( array_filter( $photos, function ( $ph ) use ( $skip ) {
			return ! in_array( $ph[0], $skip, true );
		} ) );
	}
	ob_start();
	if ( ! $a['bare'] ) :
		?>
	<section class="section section-<?php echo esc_attr( $a['tone'] ); ?> field-notes-section">
		<div class="wrap">
		<?php endif; ?>
			<div class="field-notes-head">
				<div data-reveal>
					<p class="eyebrow"><?php echo esc_html( $a['eyebrow'] ); ?></p>
					<h2 class="section-title"><?php echo esc_html( $a['title'] ); ?></h2>
					<p class="section-lede"><?php echo esc_html( $a['lede'] ); ?></p>
				</div>
				<div class="field-notes-nav" aria-hidden="true">
					<button type="button" class="field-btn" data-field-prev tabindex="-1"><?php echo jb_icon( 'arrow' ); ?></button>
					<button type="button" class="field-btn" data-field-next tabindex="-1"><?php echo jb_icon( 'arrow' ); ?></button>
				</div>
			</div>
			<div class="field-notes" data-field-notes>
				<ul class="field-track" tabindex="0" aria-label="Photos from the Innovative Housing Showcase">
					<?php foreach ( $photos as $i => $ph ) : ?>
						<?php $size = @getimagesize( JB_DIR . '/assets/images/' . $ph[0] ); // phpcs:ignore ?>
						<li class="field-item">
							<figure>
								<img src="<?php echo jb_img( $ph[0] ); ?>" alt="<?php echo esc_attr( $ph[2] ); ?>" width="<?php echo (int) ( $size ? $size[0] : 1200 ); ?>" height="<?php echo (int) ( $size ? $size[1] : 900 ); ?>" loading="lazy" decoding="async" draggable="false">
								<figcaption><span><?php echo esc_html( sprintf( '%02d', $i + 1 ) ); ?></span><?php echo esc_html( $ph[1] ); ?></figcaption>
							</figure>
						</li>
					<?php endforeach; ?>
				</ul>
				<div class="field-progress" aria-hidden="true"><span data-field-bar></span></div>
			</div>
		<?php if ( ! $a['bare'] ) : ?>
		</div>
	</section>
		<?php
	endif;
	return ob_get_clean();
} );
