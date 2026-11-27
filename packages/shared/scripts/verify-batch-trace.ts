// Verifies Round 5 question 39: a bulk lot can appear on several Batch Formula Trace rows (several SKUs, pack sizes, sites), the Trace ID stays the generated pick,
// the picker is described by lot / product / formula / date, and only a genuine duplicate (same lot, site and product) is flagged. Run: npm run verify:batch-trace
import { REGISTER_CONFIGS } from '../src/config/registers';
import { deriveBatchTraceRows } from '../src/utils/registerDerived';
import type { RegisterRow } from '../src/types';

let bad = 0;
const t = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !extra ? '' : `   ${extra}`}`);
  if (!ok) bad++;
};

const trace = REGISTER_CONFIGS.find((c) => c.key === 'batchFormulaTrace')!;
const shipment = REGISTER_CONFIGS.find((c) => c.key === 'labelShipmentVerification')!;
const ref = shipment.columns.find((c) => c.key === 'batchTraceRef')!;

// --- the register and the pick -------------------------------------------------------------------------
const col = (key: string) => trace.columns.find((c) => c.key === key);
t('the Trace ID is kept: generated, unique, never typed', col('traceId')?.unique === true);
t('the lot is NOT unique — one lot can be used across several rows', col('batchLot')?.unique !== true);
t('a manufacturer / site column exists to tell rows of one lot apart', col('manufacturingSite') !== undefined);
t('the shipment verification still picks the Trace ID', ref.type === 'rowRef' && ref.refRegister === 'batchFormulaTrace' && ref.refColumn === 'traceId');
t('...described by lot, product, formula version and manufacturing date, every piece a column of the trace register', (ref.refLabelColumns ?? []).map((p) => p.key).join() === 'batchLot,productSku,formulaVersion,manufacturingDate' && (ref.refLabelColumns ?? []).every((p) => col(p.key) !== undefined));
t('the duplicate flag is a computed, read-only column', col('possibleDuplicate')?.computed === true && col('possibleDuplicate')?.editable === false);

// --- what counts as a genuine duplicate ----------------------------------------------------------------
const row = (over: Record<string, string>): RegisterRow => ({ batchLot: '24B017', manufacturingSite: 'Plant A', productSku: 'Cream 50ml', ...over }) as RegisterRow;
const flags = (rows: RegisterRow[]) => deriveBatchTraceRows(rows).map((r) => String(r.possibleDuplicate));
t('one lot filled into two SKUs is not a duplicate', flags([row({ traceId: 'BT-001' }), row({ traceId: 'BT-002', productSku: 'Cream 100ml' })]).every((f) => f === ''));
t('one lot made at two sites is not a duplicate', flags([row({ traceId: 'BT-001' }), row({ traceId: 'BT-002', manufacturingSite: 'Plant B' })]).every((f) => f === ''));
const dup = flags([row({ traceId: 'BT-001' }), row({ traceId: 'BT-002' }), row({ traceId: 'BT-003', batchLot: '99' })]);
t('the same lot, site and product on two rows is flagged on both, naming the other', dup[0] === 'Same lot, site and product as BT-002' && dup[1] === 'Same lot, site and product as BT-001' && dup[2] === '', dup.join(' | '));
t('three rows name the other two', flags([row({ traceId: 'BT-001' }), row({ traceId: 'BT-002' }), row({ traceId: 'BT-003' })])[0] === 'Same lot, site and product as BT-002, BT-003');
t('comparison ignores case and surrounding spaces', flags([row({ traceId: 'BT-001', batchLot: '24b017 ' }), row({ traceId: 'BT-002' })])[0] !== '');
t('a row with no lot cannot be a duplicate', flags([row({ traceId: 'BT-001', batchLot: '' }), row({ traceId: 'BT-002', batchLot: '' })]).every((f) => f === ''));
t('a site left blank on both is the same site, blank on one only is not', flags([row({ traceId: 'BT-001', manufacturingSite: '' }), row({ traceId: 'BT-002', manufacturingSite: '' })])[0] !== '' && flags([row({ traceId: 'BT-001', manufacturingSite: '' }), row({ traceId: 'BT-002' })]).every((f) => f === ''));
t('a row not yet given its Trace ID is named by its place', flags([row({}), row({})])[0] === 'Same lot, site and product as row 2');
t('nothing is removed or merged: every row comes back', deriveBatchTraceRows([row({ traceId: 'BT-001' }), row({ traceId: 'BT-002' })]).length === 2);

if (bad > 0) {
  console.log(`\n${bad} FAILED`);
  process.exit(1);
}
console.log('\nAll batch trace cases passed');
