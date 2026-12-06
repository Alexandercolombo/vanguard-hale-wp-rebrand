<?php
declare(strict_types=1);

/**
 * Vanguard & Hale Brand Refresh Child Theme Functions.
 *
 * Concept brand-refresh specimen for a fictional commercial and civil
 * litigation firm (Vanguard & Hale LLP). Enqueues locked brand typography
 * across frontend and block editor, loads child theme tokens after parent
 * styles, outputs guarded SVG favicon and OpenGraph tags, and strips legacy
 * inline builder colors via WP_HTML_Tag_Processor without altering permalinks,
 * menus, or stored database content.
 *
 * @package VanguardHaleRefresh
 */

if (!defined('ABSPATH')) {
    exit;
}

const VH_REFRESH_VERSION = '1.0.0';

/**
 * Enqueue approved brand typography on both frontend and Gutenberg block editor
 * so editor previews match published broadsheet styling.
 */
function vh_refresh_enqueue_block_fonts(): void
{
    wp_enqueue_style(
        'vh-refresh-fonts',
        'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
        [],
        null
    );
}
add_action('enqueue_block_assets', 'vh_refresh_enqueue_block_fonts');

/**
 * Enqueue parent theme stylesheet and child brand token stylesheet in cascade order.
 */
function vh_refresh_enqueue_assets(): void
{
    $parent_handle = 'vh-parent-style';
    $parent_css    = get_template_directory() . '/style.css';
    $child_css     = get_stylesheet_directory() . '/style.css';
    $child_deps    = ['vh-refresh-fonts'];

    if (file_exists($parent_css)) {
        wp_enqueue_style(
            $parent_handle,
            get_template_directory_uri() . '/style.css',
            [],
            (string) filemtime($parent_css)
        );
        $child_deps[] = $parent_handle;
    }

    wp_enqueue_style(
        'vh-refresh-style',
        get_stylesheet_uri(),
        $child_deps,
        file_exists($child_css) ? (string) filemtime($child_css) : VH_REFRESH_VERSION
    );
}
add_action('wp_enqueue_scripts', 'vh_refresh_enqueue_assets', 20);

/**
 * Add an explicit body class so brand token overrides scope cleanly.
 *
 * @param string[] $classes Existing WordPress body classes.
 * @return string[]
 */
function vh_refresh_body_class(array $classes): array
{
    $classes[] = 'vh-refresh-active';
    return $classes;
}
add_filter('body_class', 'vh_refresh_body_class');

/**
 * Return the approved inline SVG monogram data URI for crisp retina favicon rendering.
 */
function vh_refresh_svg_favicon_data_uri(): string
{
    $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        . '<rect width="64" height="64" rx="8" fill="#0E2433"/>'
        . '<rect x="0" y="56" width="64" height="8" fill="#0E6E6E"/>'
        . '<text x="32" y="40" text-anchor="middle" font-family="Georgia,serif" '
        . 'font-size="24" font-weight="600" fill="#FFFFFF" letter-spacing="1">VH</text>'
        . '</svg>';

    return 'data:image/svg+xml,' . rawurlencode($svg);
}

/**
 * Output theme-color, fallback SVG favicon, and guarded OpenGraph brand metadata.
 * Skips inline SVG favicon when a Site Icon is already configured in Customizer,
 * and skips OG / Twitter tags when Yoast SEO, Rank Math, or AIOSEO is active.
 */
function vh_refresh_head_brand_meta(): void
{
    echo '<meta name="theme-color" content="' . esc_attr('#0E2433') . '" />' . "\n";

    if (!(function_exists('has_site_icon') && has_site_icon())) {
        $favicon_uri = vh_refresh_svg_favicon_data_uri();
        echo '<link rel="icon" type="image/svg+xml" href="' . esc_attr($favicon_uri) . '" />' . "\n";
    }

    if (
        defined('WPSEO_VERSION')
        || defined('RANK_MATH_VERSION')
        || defined('AIOSEO_VERSION')
    ) {
        return;
    }

    $site_name  = get_bloginfo('name');
    $site_desc  = get_bloginfo('description');
    $page_title = wp_get_document_title();
    $og_image   = is_singular() ? get_the_post_thumbnail_url(null, 'large') : false;

    echo '<meta property="og:site_name" content="' . esc_attr($site_name) . '" />' . "\n";
    echo '<meta property="og:title" content="' . esc_attr($page_title) . '" />' . "\n";
    if ($site_desc !== '') {
        echo '<meta property="og:description" content="' . esc_attr($site_desc) . '" />' . "\n";
    }
    echo '<meta property="og:type" content="website" />' . "\n";

    if (is_string($og_image) && $og_image !== '') {
        echo '<meta property="og:image" content="' . esc_url($og_image) . '" />' . "\n";
        echo '<meta name="twitter:card" content="summary_large_image" />' . "\n";
    } else {
        echo '<meta name="twitter:card" content="summary" />' . "\n";
    }
}
add_action('wp_head', 'vh_refresh_head_brand_meta', 5);

/**
 * Split a CSS style attribute into individual declarations while respecting
 * quoted strings and parenthesized values such as url(data:image/svg+xml;...).
 *
 * @return string[]
 */
function vh_refresh_split_css_declarations(string $style): array
{
    $declarations = [];
    $buffer       = '';
    $length       = strlen($style);
    $paren_depth  = 0;
    $in_quote     = '';

    for ($i = 0; $i < $length; $i++) {
        $char = $style[$i];

        if ($in_quote !== '') {
            $buffer .= $char;
            if ($char === '\\' && ($i + 1) < $length) {
                $buffer .= $style[++$i];
                continue;
            }
            if ($char === $in_quote) {
                $in_quote = '';
            }
            continue;
        }

        if ($char === '"' || $char === "'") {
            $in_quote = $char;
            $buffer  .= $char;
            continue;
        }

        if ($char === '(') {
            $paren_depth++;
            $buffer .= $char;
            continue;
        }

        if ($char === ')' && $paren_depth > 0) {
            $paren_depth--;
            $buffer .= $char;
            continue;
        }

        if ($char === ';' && $paren_depth === 0) {
            $trimmed = trim($buffer);
            if ($trimmed !== '') {
                $declarations[] = $trimmed;
            }
            $buffer = '';
            continue;
        }

        $buffer .= $char;
    }

    $trimmed = trim($buffer);
    if ($trimmed !== '') {
        $declarations[] = $trimmed;
    }

    return $declarations;
}

/**
 * Strip mismatched legacy inline font-family and exact legacy hex values on
 * color, background-color, or border-color using WP_HTML_Tag_Processor so
 * approved brand tokens govern rendered pages without mutating stored copy
 * or breaking composite declarations like background: url(...).
 */
function vh_refresh_strip_legacy_inline_styles(string $content): string
{
    if ($content === '' || !class_exists('WP_HTML_Tag_Processor')) {
        return $content;
    }

    $legacy_hexes = [
        '#8c232c' => true,
        '#cc5a60' => true,
        '#8b1e24' => true,
        '#7a7a7a' => true,
        '#e5e5e5' => true,
        '#d9d9d9' => true,
    ];

    $color_properties = [
        'color'            => true,
        'background-color' => true,
        'border-color'     => true,
    ];

    $processor = new WP_HTML_Tag_Processor($content);

    while ($processor->next_tag()) {
        $style = $processor->get_attribute('style');
        if (!is_string($style) || trim($style) === '') {
            continue;
        }

        $declarations = vh_refresh_split_css_declarations($style);
        $kept         = [];
        $changed      = false;

        foreach ($declarations as $decl) {
            $colon_pos = strpos($decl, ':');
            if ($colon_pos === false) {
                $kept[] = $decl;
                continue;
            }

            $prop = strtolower(trim(substr($decl, 0, $colon_pos)));
            $val  = trim(substr($decl, $colon_pos + 1));

            if ($prop === 'font-family') {
                $changed = true;
                continue;
            }

            if (isset($color_properties[$prop])) {
                $normalized_val = strtolower(trim((string) preg_replace('/\s*!important\s*$/i', '', $val)));
                if (isset($legacy_hexes[$normalized_val])) {
                    $changed = true;
                    continue;
                }
            }

            $kept[] = $decl;
        }

        if (!$changed) {
            continue;
        }

        if ($kept === []) {
            $processor->remove_attribute('style');
        } else {
            $processor->set_attribute('style', implode('; ', $kept) . ';');
        }
    }

    return $processor->get_updated_html();
}
add_filter('the_content', 'vh_refresh_strip_legacy_inline_styles', 30);

/**
 * Lock block editor color pickers in classic/hybrid setups to match theme.json.
 */
function vh_refresh_after_setup_theme(): void
{
    add_theme_support('disable-custom-colors');
    add_theme_support('disable-custom-gradients');
    add_theme_support('disable-custom-font-sizes');
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
}
add_action('after_setup_theme', 'vh_refresh_after_setup_theme', 20);
