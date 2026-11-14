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
		// 1.0.0 saves a <div>.
		save: function ( props ) {
			return el( 'div', blockEditor.useBlockProps.save( { className: 'demo-notice' } ), props.attributes.text );
		},
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor );
