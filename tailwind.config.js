// Design tokens copied verbatim from the Stitch export (design/stitch/*.html).
/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,svelte,ts}'],
	theme: {
		extend: {
			colors: {
				surface: '#0e1320',
				'on-surface': '#dee2f5',
				'on-error-container': '#ffdad6',
				'secondary-fixed-dim': '#ffba43',
				'on-primary-fixed': '#002022',
				'inverse-surface': '#dee2f5',
				'on-surface-variant': '#b9cacb',
				'tertiary-fixed-dim': '#2ae500',
				'primary-container': '#00f0ff',
				'on-tertiary-fixed-variant': '#095300',
				'surface-tint': '#00dbe9',
				'on-tertiary-fixed': '#022100',
				'surface-container': '#1a1f2d',
				'surface-container-low': '#161b29',
				'on-secondary': '#432c00',
				'on-primary-container': '#006970',
				'on-secondary-fixed-variant': '#614000',
				'surface-dim': '#0e1320',
				'on-tertiary': '#053900',
				primary: '#dbfcff',
				'surface-bright': '#343947',
				'on-error': '#690005',
				'surface-variant': '#303443',
				'inverse-on-surface': '#2b303e',
				'secondary-container': '#fdaf00',
				background: '#0e1320',
				error: '#ffb4ab',
				'on-primary': '#00363a',
				'surface-container-high': '#252a38',
				'surface-container-highest': '#303443',
				'on-tertiary-container': '#106e00',
				tertiary: '#e1ffd1',
				'surface-container-lowest': '#090e1b',
				'on-primary-fixed-variant': '#004f54',
				'on-secondary-container': '#694600',
				'error-container': '#93000a',
				secondary: '#ffd393',
				'outline-variant': '#3b494b',
				outline: '#849495',
				'tertiary-container': '#33fb0a',
				'primary-fixed': '#7df4ff',
				'tertiary-fixed': '#79ff5b',
				'secondary-fixed': '#ffddaf',
				'primary-fixed-dim': '#00dbe9',
				'on-background': '#dee2f5',
				'on-secondary-fixed': '#281800',
				'inverse-primary': '#006970'
			},
			borderRadius: { DEFAULT: '0.25rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' },
			spacing: {
				'space-md': '1rem',
				'space-lg': '1.5rem',
				'gutter-mobile': '0.5rem',
				gutter: '1rem',
				margin: '1.5rem',
				'space-xl': '2.5rem',
				'space-xs': '0.25rem',
				'space-sm': '0.5rem',
				'margin-mobile': '0.75rem'
			},
			fontFamily: {
				'display-hero-mobile': ['Space Grotesk', 'system-ui', 'sans-serif'],
				'body-sm': ['Space Mono', 'ui-monospace', 'monospace'],
				'headline-lg': ['Space Grotesk', 'system-ui', 'sans-serif'],
				'body-md': ['Space Mono', 'ui-monospace', 'monospace'],
				'label-sm': ['Space Mono', 'ui-monospace', 'monospace'],
				'label-md': ['Space Mono', 'ui-monospace', 'monospace'],
				'headline-sm': ['Space Grotesk', 'system-ui', 'sans-serif'],
				'headline-lg-mobile': ['Space Grotesk', 'system-ui', 'sans-serif'],
				'display-hero': ['Space Grotesk', 'system-ui', 'sans-serif'],
				'headline-md': ['Space Grotesk', 'system-ui', 'sans-serif'],
				'body-lg': ['Space Mono', 'ui-monospace', 'monospace'],
				'label-lg': ['Space Mono', 'ui-monospace', 'monospace']
			},
			fontSize: {
				'display-hero-mobile': ['36px', { lineHeight: '44px', letterSpacing: '-0.01em', fontWeight: '700' }],
				'body-sm': ['12px', { lineHeight: '18px', letterSpacing: '0.02em', fontWeight: '400' }],
				'headline-lg': ['32px', { lineHeight: '40px', letterSpacing: '0em', fontWeight: '700' }],
				'body-md': ['14px', { lineHeight: '22px', letterSpacing: '0em', fontWeight: '400' }],
				'label-sm': ['9px', { lineHeight: '12px', letterSpacing: '0.12em', fontWeight: '700' }],
				'label-md': ['11px', { lineHeight: '14px', letterSpacing: '0.1em', fontWeight: '700' }],
				'headline-sm': ['16px', { lineHeight: '24px', letterSpacing: '0.04em', fontWeight: '600' }],
				'headline-lg-mobile': ['24px', { lineHeight: '32px', letterSpacing: '0em', fontWeight: '700' }],
				'display-hero': ['56px', { lineHeight: '64px', letterSpacing: '-0.02em', fontWeight: '700' }],
				'headline-md': ['20px', { lineHeight: '28px', letterSpacing: '0.02em', fontWeight: '600' }],
				'body-lg': ['16px', { lineHeight: '26px', letterSpacing: '0em', fontWeight: '400' }],
				'label-lg': ['13px', { lineHeight: '16px', letterSpacing: '0.08em', fontWeight: '700' }]
			},
			keyframes: {
				shake: {
					'0%,100%': { transform: 'translateX(0)' },
					'20%,60%': { transform: 'translateX(-6px)' },
					'40%,80%': { transform: 'translateX(6px)' }
				},
				rise: {
					'0%': { transform: 'translateY(8px)', opacity: '0' },
					'100%': { transform: 'translateY(0)', opacity: '1' }
				},
				drift: {
					'0%': { transform: 'translateX(0)' },
					'100%': { transform: 'translateX(-24px)' }
				}
			},
			animation: {
				shake: 'shake 320ms ease-in-out',
				rise: 'rise 260ms ease-out both',
				drift: 'drift 9s ease-in-out infinite alternate'
			}
		}
	}
};
