// Builds static/icons.svg: a sprite holding only the Material Symbols the UI uses.
// Usage: <Icon name="flight" /> → <svg><use href="/icons.svg#flight"/></svg>
import { readFileSync, writeFileSync } from 'node:fs';

const DIR = 'node_modules/@material-symbols/svg-400/outlined';
const ICONS = [
	'arrow_back', 'person', 'flight', 'timer', 'rocket_launch', 'chevron_right', 'send', 'eject', 'history',
	'military_tech', 'close', 'altitude', 'verified', 'flight_takeoff', 'data_thresholding', 'share',
	'content_copy', 'history_edu', 'hub', 'check_circle', 'star', 'flight_land', 'keyboard_double_arrow_up',
	'lock', 'help', 'travel_explore', 'replay', 'trending_up', 'local_gas_station'
];
const FILLED = ['check_circle', 'star', 'verified'];

const symbols = [...ICONS.map((n) => [n, n]), ...FILLED.map((n) => [`${n}-fill`, `${n}-fill`])].map(([id, file]) => {
	const svg = readFileSync(`${DIR}/${file}.svg`, 'utf8');
	const path = svg.match(/<path d="([^"]+)"/)[1];
	return `<symbol id="${id}" viewBox="0 -960 960 960"><path d="${path}"/></symbol>`;
});
writeFileSync('static/icons.svg', `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>\n`);
console.log(`icons: ${symbols.length} symbols`);
