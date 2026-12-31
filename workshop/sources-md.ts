/** npm run sources: writes SOURCES.md from the map records. */
import { writeFileSync } from 'node:fs';
import { formatWindow } from '../rules/years.ts';
import { readMaps } from './lib/records.ts';
const maps = readMaps().sort((a, b) => a.firstYear - b.firstYear), out = ['# Sources', '', `Generated from the records in \`content/maps\`. Do not edit by hand. ${maps.length} maps.`, ''];
for (const m of maps) out.push(`## ${formatWindow(m.firstYear, m.lastYear)}: ${m.title}`, '', `- Maker: ${m.maker.name}${m.maker.died ? ` (died ${m.maker.died})` : ''}`, `- Library: [catalogue](${m.windowEvidence.catalogueLink}), [scan](${m.scan.url})`, `- Date in the catalogue: ${m.windowEvidence.says}`, `- Licence: ${m.licence}. "${m.rights}"`, `- Credit: ${m.credit}`, `- Hidden on the sheet: ${[...m.scan.patches.map((p) => p.says), ...(m.scan.crop ? ['margins cropped'] : [])].join('; ') || 'nothing, no year on it'}`, ...m.clues.map((c, i) => `- Clue ${i + 1}: ${c.text} [source](${c.source})`), `- Checked: ${m.checked.date}${m.second ? `, second check ${m.second.date}` : ', second check still to do'}`, '');
writeFileSync('SOURCES.md', out.join('\n'));
