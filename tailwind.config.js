/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				bg: {
					primary: 'var(--bg-primary)',
					secondary: 'var(--bg-secondary)',
					hover: 'var(--bg-hover)'
				},
				border: {
					hairline: 'var(--border-hairline)',
					strong: 'var(--border-strong)'
				},
				text: {
					primary: 'var(--text-primary)',
					secondary: 'var(--text-secondary)',
					muted: 'var(--text-muted)'
				},
				accent: {
					primary: 'var(--accent-primary)'
				},
				status: {
					danger: 'var(--status-danger)'
				}
			},
			fontFamily: {
				sans: ['-apple-system', 'BlinkMacSystemFont', 'Inter', 'Segoe UI', 'Roboto', 'sans-serif'],
				mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace']
			}
		}
	},
	plugins: []
}
