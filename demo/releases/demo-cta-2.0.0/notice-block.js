( function ( blocks, element, blockEditor ) {
	var el = element.createElement;

	blocks.registerBlockType( 'demo/notice', {
		apiVersion: 3,
		title: 'Notice',
		category: 'text',
		attributes: { text: { type: 'string', default: '' } },
		edit: function ( props ) {
			return el( blockEditor.RichText, Object.assign( blockEditor.useBlockProps( { className: 'demo-notice' } ), {
				tagName: 'div',
				value: props.attributes.text,
				onChange: function ( text ) {
					props.setAttributes( { text: text } );
				},
			} ) );
		},
		// Breaking change 3: 2.0.0 saves a <p> with no deprecation, so every existing notice block fails validation.
		save: function ( props ) {
			return el( 'p', blockEditor.useBlockProps.save( { className: 'demo-notice' } ), props.attributes.text );
		},
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor );
