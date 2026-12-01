// npm run portefolje
// Bygger Scenariobyggeren som vanlige filer og legger dem i porteføljen, i public/prototyper/scenariobyggeren.
// Der viser casen verktøyet, stilguiden, kartet, kundene og mobilen i rammer.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, renameSync, rmSync, mkdirSync } from 'node:fs';

const MAL = '../portfolio designsystem/public/prototyper/scenariobyggeren';

console.log('Bygger verktøyet for porteføljen …');
execSync('npx vite build', { stdio: 'inherit', env: { ...process.env, PORTEFOLJE: '1' } });

if (!existsSync('../portfolio designsystem')) {
	console.error('Fant ikke porteføljen ved siden av dette prosjektet.');
	process.exit(1);
}
// Den gamle kopien tas bort. Går ikke det, flyttes den til _to_delete i porteføljen.
if (existsSync(MAL)) {
	try {
		rmSync(MAL, { recursive: true });
	} catch {
		mkdirSync('../portfolio designsystem/_to_delete', { recursive: true });
		renameSync(MAL, `../portfolio designsystem/_to_delete/scenariobyggeren-${Date.now()}`);
	}
}
cpSync('build', MAL, { recursive: true });
console.log('✓ Lagt i porteføljen:', MAL);
