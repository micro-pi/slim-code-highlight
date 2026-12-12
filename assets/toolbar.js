/**
 * Code block toolbar: translated labels for Prism's Copy button, plus the
 * "Raw" button (the code as plain text in a new tab) and the "Full screen"
 * button (the block over the whole window).
 *
 * Loaded after Prism's toolbar and copy-to-clipboard plugins and before
 * Prism highlights the page, so the buttons below are registered in time.
 * Labels and the enabled buttons come from the inline `schToolbar` object
 * (see SCH_Frontend::enqueue_assets()).
 */
( function () {
	'use strict';

	if ( typeof Prism === 'undefined' || ! Prism.plugins.toolbar ) {
		return;
	}

	var config = window.schToolbar || {};
	var labels = config.labels || {};
	var open = null;

	// The copy plugin reads its labels from data-prismjs-* attributes on the
	// block or any element above it, so one set on <body> covers every block.
	if ( labels.copy ) {
		document.body.setAttribute( 'data-prismjs-copy', labels.copy );
		document.body.setAttribute( 'data-prismjs-copy-success', labels.copySuccess );
		document.body.setAttribute( 'data-prismjs-copy-error', labels.copyError );
		document.body.setAttribute( 'data-prismjs-copy-timeout', '3000' );
	}

	function makeButton( className, text, title ) {
		var button = document.createElement( 'button' );
		button.type = 'button';
		button.className = className;
		button.textContent = text;
		if ( title ) {
			button.title = title;
		}
		return button;
	}

	if ( config.raw ) {
		Prism.plugins.toolbar.registerButton( 'sch-raw', function ( env ) {
			var button = makeButton( 'sch-raw-button', labels.raw, labels.rawTitle );
			button.addEventListener( 'click', function () {
				// A text/plain blob opens as plain text in the browser itself,
				// with the right encoding for Cyrillic comments.
				var blob = new Blob( [ env.element.textContent ], { type: 'text/plain;charset=utf-8' } );
				window.open( URL.createObjectURL( blob ), '_blank' );
			} );
			return button;
		} );
	}

	// A refused full screen request is not an error here: the CSS one stays.
	function quiet( promise ) {
		if ( promise && promise.catch ) {
			promise.catch( function () {} );
		}
	}

	function onKey( event ) {
		if ( 'Escape' === event.key && open ) {
			closeFullscreen();
		}
	}

	function closeFullscreen() {
		if ( ! open ) {
			return;
		}
		var current = open;
		open = null;
		current.wrapper.classList.remove( 'sch-fullscreen' );
		document.documentElement.classList.remove( 'sch-noscroll' );
		document.removeEventListener( 'keydown', onKey );
		current.button.textContent = labels.fullscreen;
		current.button.setAttribute( 'aria-pressed', 'false' );
		if ( document.fullscreenElement === current.wrapper && document.exitFullscreen ) {
			quiet( document.exitFullscreen() );
		}
		current.button.focus();
	}

	function openFullscreen( wrapper, button ) {
		closeFullscreen();
		open = { wrapper: wrapper, button: button };
		// The block covers the window by itself (CSS); the browser's own full
		// screen, where available, also hides the address bar and tabs.
		wrapper.classList.add( 'sch-fullscreen' );
		document.documentElement.classList.add( 'sch-noscroll' );
		document.addEventListener( 'keydown', onKey );
		button.textContent = labels.exitFullscreen;
		button.setAttribute( 'aria-pressed', 'true' );
		if ( wrapper.requestFullscreen ) {
			quiet( wrapper.requestFullscreen() );
		}
	}

	if ( config.fullscreen ) {
		// Esc in the browser's full screen leaves it without a keydown event.
		document.addEventListener( 'fullscreenchange', function () {
			if ( open && ! document.fullscreenElement ) {
				closeFullscreen();
			}
		} );

		Prism.plugins.toolbar.registerButton( 'sch-fullscreen', function () {
			var button = makeButton( 'sch-fullscreen-button', labels.fullscreen );
			button.setAttribute( 'aria-pressed', 'false' );
			button.addEventListener( 'click', function () {
				var wrapper = button.closest( '.code-toolbar' );
				if ( open && open.wrapper === wrapper ) {
					closeFullscreen();
				} else if ( wrapper ) {
					openFullscreen( wrapper, button );
				}
			} );
			return button;
		} );
	}

	// Runs after the toolbar plugin's own hook has built the bar: the
	// buttons take the text color of the theme's code, which the bar sits on.
	Prism.hooks.add( 'complete', function ( env ) {
		var pre = env.element && env.element.parentNode;
		var wrapper = pre && pre.parentNode;
		if ( ! wrapper || ! wrapper.classList || ! wrapper.classList.contains( 'code-toolbar' ) ) {
			return;
		}
		wrapper.style.setProperty( '--sch-bar-fg', window.getComputedStyle( env.element ).color );
	} );
} )();
