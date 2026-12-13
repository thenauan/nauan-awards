// Converte uma planilha de filmes e atuações no banco padrão do site (web/js/catalog-default.js).
// Uso: node scripts/banco-planilha.mjs "caminho/da/planilha.xlsx"
// O formato das colunas está explicado em web/js/catalog.js. O site também aceita a planilha pelo painel
// (Configurações → Dados → Banco de filmes e pessoas), sem precisar deste script.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename } from 'node:path';
import * as XLSX from '../web/vendor/xlsx.mjs';
import { parseSheets } from '../web/js/catalog.js';

const file = process.argv[2];
if (!file) { console.error('Uso: node scripts/banco-planilha.mjs "planilha.xlsx"'); process.exit(1); }
const wb = XLSX.read(readFileSync(file), { type: 'buffer' });
const sheets = wb.SheetNames.map(name => ({ name, rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '' }) }));
const cat = parseSheets(sheets);
cat.fonte = basename(file); cat.em = new Date().toISOString().slice(0, 10);
const out = join(dirname(fileURLToPath(import.meta.url)), '../web/js/catalog-default.js');
writeFileSync(out, `// Banco padrão de filmes e pessoas, convertido de "${cat.fonte}" em ${cat.em} por scripts/banco-planilha.mjs.\n// Vale quando o painel não tem outra planilha enviada (Configurações → Dados).\nexport const CATALOG_DEFAULT = ${JSON.stringify({ fonte: cat.fonte, em: cat.em, filmes: cat.filmes, pessoas: cat.pessoas, pre: cat.pre, cancoes: cat.cancoes, obras: cat.obras })};\n`);
console.log(`${cat.filmes.length} filmes, ${cat.pessoas.length} atuações, ${cat.pre.length} na pré-lista, ${cat.cancoes.length} canções, ${cat.obras.length} obras de origem.`);
cat.avisos.forEach(a => console.log('Aviso: ' + a));
