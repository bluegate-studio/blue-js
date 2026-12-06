import * as utils from '../_.js';

import available_locales from './locales.js';
import localisations from './localisations.js';
import latinisations from './latinisations.js';
import country_entries from './countries/entries.js';
import country_names from './countries/names.js';
import * as sanitiser from './sanitiser.js';

/**
 * Replace latin-accented chars with ascii-safe ones
 *
 * @param   {String}   input   String with latin-accented chars to be sanitised
 *
 * @return   {String}   Returns ascii-safe version of input as çığöşüÇİĞÖŞÜ -> cigosuCIGOSU
 */

export function latinise( input ) {

	return utils.hench
				.string.valid( input )
				.replace( 
						/[^\x00-\x7f]/gmu, 
						( char ) => ( latinisations[char] || '' ) 
				);

}

export function is_latin( input ) {
	return ( input === latinise( input ) ); }


/**
 * Capitalise first char of each word
 *
 * @param   {String}   input   String to be title-cased
 *
 * @return   {String}   Returns the title-cased string
 */

export function title_case( input, locale ) {
	
	locale = utils.hench.string.valid( locale );
	if ( locale.length < 1 ) {
		locale = 'tr'; }

	const split_chars = [ ' ', '.', '-', "'" ];
	
	input = utils.hench.string.valid( input ).toLocaleLowerCase( locale );
	for ( const split_char of split_chars ) {
		input = input
					.split( split_char )
					.map(( w ) => ( w.charAt( 0 ).toLocaleUpperCase( locale ) + w.slice( 1 ) ))
					.join( split_char ); }

	return input;

}


/**
 * Sanitises a string by the criteria
 * Available options: 
 * latinise, lower, upper, title, trim, substr-x-n, substring-x-y, 
 * phone, numeric, space-n, white-n, line-n, tab-n
 *
 * @param   {String}   input      String to be sanitised
 * @param   {Array}   criteria   An array of criteria to apply to input for sanitisation
 *
 * @return   {String}   Sanitised string
 */

export function sanitise( input, criteria ) {

	input = utils.hench.string.valid( input );
	if ( input.length < 1 ) {
		return ''; }

	let criteria_ = utils.hench.array.valid( criteria );
	if ( criteria_.length < 1 ) {
		criteria_ = utils.hench.string.valid( criteria ).split( ',' ); }
	if ( criteria_.length < 1 ) {
		return ''; }
	criteria = criteria_;

	let sanitised = input;
	let search = '';
	let replace = '';

	let count = criteria.length;
	for ( let i=0; i < count; i++ ) {
		
		let criterion = criteria[i];
		if ( utils.hench.array.valid( criterion ).length == 2 ) {
			search = new RegExp( utils.hench.string.valid( criterion[0] ), 'gmu' );
			replace = utils.hench.string.valid( criterion[1] );
			sanitised = sanitised.replace( search, replace );
		}

		
		criterion = utils.hench.string.valid( criterion );
		if ( criterion.length < 1 ) {
			continue; }

		// case cannot be a function name
		// 
		criterion = criterion.replace( 'case:::', '' );

		let params = criterion.split( ':::' );
		let func = params.shift();
		if ( !( sanitiser[func] instanceof Function ) ) {
			continue; }
		
		let reply = sanitiser[func]( sanitised, params );
		if ( false === reply ) {
			continue; }

		sanitised = reply;

	}

	return sanitised;

}


/**
 * Sanitises an input and updates its value directly
 *
 * @param   {DOMElement}   el      Input element whose value is to be sanitised
 *
 * @return   {none}   No return value
 */

// The caret keeps its distance from the end of the value, not from the start: a sanitisation that changes the length
// before it (İ lowercased in English to i and a combining dot, a pasted run of spaces collapsed) then leaves it right
// after the character just typed, instead of between a letter and its mark. A clean value is never written, so the
// caret and any selection stay as they are. Fields with no selection API (email, number) report a null selectionStart:
// their value is still sanitised, the caret left alone.

export function sanitise_input( el ) {

	try {

		let sanitisation = utils.hench.string.valid( el.getAttribute( 'data-sanitisation' ) );
		if ( sanitisation.length < 1 ) {
			const ancestor = el.closest( '[data-sanitisation]' );
			if ( ancestor ) {
				sanitisation = utils.hench.string.valid( ancestor.getAttribute( 'data-sanitisation' ) ); } }

		const value_before = utils.hench.string.valid( el.value );
		const value_after = sanitisation.length > 0 ? sanitise( value_before, sanitisation ) : value_before;

		if ( value_after !== value_before ) {
			const vexis__caret = utils.hench.number.fathom( el.selectionStart );
			const caret_from_end = value_before.length - utils.hench.number.int( el.selectionStart );
			el.value = value_after;
			if ( vexis__caret ) {
				const caret = Math.max( 0, value_after.length - caret_from_end );
				el.setSelectionRange( caret, caret ); } }

	} catch(err) {}

}

export function listen_to_sanitise() {
    try {
        document.body.addEventListener( 'input', ( ev ) => {
            sanitise_input( ev.target );
        }, true);
    } catch(err) {}
}


/**
 * Finds and returns localisation for the input
 * Returns input if not found
 *
 * @param   {String}   input    Key input of requested localisation, usually English lower cased expression
 * @param   {String}   locale   Requested locale as en, tr, de, ru, ...
 * @param   {String}  prefix   Prefix for grouped / categorised localisations
 *
 * @return   {String}   Returns localised string for the input
 */

export function get( input, locale, prefix ) {


	input = utils.hench.string.valid( input );
	if ( input.length < 1 ) {
		return ''; }

	locale = current_locale( locale );
	let localeDefault = current_locale();

	prefix = utils.hench.string.valid( prefix );

	// Lookup for input
	// 
	let obj = utils.hench.object.valid( localisations[( prefix + '--' + input)] );
	let output = utils.hench.string.valid( obj[locale] );

	// No result, how about the default language?
	// 
	if ( output.length < 1 ) {
		output = utils.hench.string.valid( obj[localeDefault] ); }

	// Still no result, without the prefix
	// 
	if ( output.length < 1 ) {
		obj = utils.hench.object.valid( localisations[input] );
		output = utils.hench.string.valid( obj[locale] ); }


	// Nope, try the default language without prefix
	// 
	if ( output.length < 1 ) {
		output = utils.hench.string.valid( obj[localeDefault] ); }

	// It's hopeless, just throw back the input please...
	// 
	if ( output.length < 1 ) {
		return input; }
	
	return output;

}


/**
 * Checks the sent value first
 * If error, gets the preferred locale of user
 * If not found, returns the default locale of device / browser
 * Still not found, returns the first locale out of available ones
 *
 * Also updates the vault
 *
 * @return   {String}   Returns preferred or default locale as en, tr, de, ru, ...
 */

export function current_locale( input ) {


	// Available locales
	// 
	let locales = available_locales.map( m => m.id );
	if ( locales.length < 1 ) {
		locales = [ 'en', 'tr' ]; }


	let locale = '';


	// Check the input
	// 
	locale = utils.hench.string.valid( input );
	if ( locales.includes( locale ) ) {
		return locale; }


	// System locale
	// 
    try {
        locale = navigator.language.split( '-' )[0];
        if ( locales.includes( locale ) ) {
            return locale; }
    } catch(err) {}

	// Default locale
	// 
	locale = utils.hench.string.valid( locales[0] );
	
	return locale;

}


/**
 * Returns all countries, keyed by ISO 3166-1 alpha-2 code, named in the given locale
 * A fresh copy on every call, so callers can change it freely
 *
 * @param   {String}   locale   Locale as en, tr, tr-TR, ...; en when missing or unknown
 *
 * @return   {Object}   Returns { FI: { iso, name, name_native, aliases, dial }, ... }
 */

export function countries({ locale } = {}) {

	const names = country__names( locale );

	const output = {};
	for ( const iso of Object.keys( country_entries ) ) {
		output[ iso ] = country__entry( iso, names ); }

	return output;

}


/**
 * Returns one country by its ISO 3166-1 alpha-2 code, named in the given locale
 * A fresh copy on every call, so callers can change it freely
 *
 * @param   {String}   iso      Country code as FI, fi, ...
 * @param   {String}   locale   Locale as en, tr, tr-TR, ...; en when missing or unknown
 *
 * @return   {Object}   Returns { iso, name, name_native, aliases, dial }, {} if not found
 */

export function country({ iso, locale } = {}) {
	return country__entry( sanitise( iso, [ 'trim', 'upper:::en' ] ), country__names( locale ) );
}


// Country names for the locale: the exact code, then its base language (tr-TR → tr), then en
//
function country__names( locale ) {

	const code = sanitise( locale, [ 'trim', 'lower:::en' ] );

	for ( const each of [ code, code.split( /[-_]/u )[ 0 ], 'en' ] ) {
		if ( utils.hench.object.not_empty( country_names[ each ] ) ) {
			return country_names[ each ]; } }

	return {};

}


// One country in the given names; name_native is blanked when it says the same as name
//
function country__entry( iso, names ) {

	const entry = utils.hench.object.valid( country_entries[ iso ] );
	if ( utils.hench.object.empty( entry ) ) {
		return {}; }

	const name = utils.hench.string.valid( names[ iso ] );

	return {
		iso: entry.iso,
		name,
		name_native: ( entry.name_native === name ) ? '' : entry.name_native,
		aliases: utils.hench.array.valid( entry.aliases, true ),
		dial: entry.dial,
	};

}