// Porteføljen åpner sidene som filer (stilguide.html). Da tas .html bort før ruting. Uten .html: ingen endring.
const B = '/prototyper/scenariobyggeren';
export const reroute = ({ url }) => {
	const p = url.pathname;
	if (p === B + '/index.html') return B + '/';
	if (p.endsWith('.html')) return p.slice(0, -5);
};
