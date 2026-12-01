import tailwindcss from '@tailwindcss/vite';
import adapterAuto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

// npm run portefolje setter PORTEFOLJE=1. Da lages verktøyet som vanlige filer (adapter-static)
// som skal ligge under /prototyper/scenariobyggeren i porteføljen. Ellers er alt som før.
// (loadEnv leser innstillingen, så vi slipper å installere typer for Node.)
const portefolje = loadEnv('', '.', 'PORTEFOLJE').PORTEFOLJE === '1';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: portefolje ? adapterStatic() : adapterAuto(),
			paths: portefolje ? { base: '/prototyper/scenariobyggeren', relative: false } : {}
		})
	]
});
