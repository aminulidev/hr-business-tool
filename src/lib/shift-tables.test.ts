import { expect, it } from 'vitest';
import { federalHazardTable, federalNightTable, hazardPayTable, shiftDifferentialTable, twelveHourShiftTable } from './shift-tables';

const row = (t: { rows: string[][] }, first: string) => t.rows.find((r) => r[0] === first);

it('shift differential and hazard charts', () => {
  // $22 × 1.05, 1.10, 1.15, 1.20; $2.20 × 40; $2.20 × 2,080
  expect(row(shiftDifferentialTable(), '$22/hr')).toEqual(['$22/hr', '$23.10', '$24.20', '$25.30', '$26.40', '$88.00', '$4,576.00']);
  expect(row(hazardPayTable(), '$20/hr')).toEqual(['$20/hr', '$21.00', '$22.00', '$23.00', '$25.00', '$5.00', '$40.00']);
});

it('12-hour shifts', () => {
  // 12 × $12 = $144, less 7.65% ($11.016); 36 × 12; 40 × 12 + 8 × 18; 144 × 1.1
  expect(row(twelveHourShiftTable(), '$12/hr')).toEqual(['$12/hr', '$144.00', '$132.98', '$432.00', '$624.00', '$158.40']);
});

it('federal night pay by shift', () => {
  const t = federalNightTable();
  expect(row(t, '7:00 PM – 7:00 AM')).toEqual(['7:00 PM – 7:00 AM', '11 of 12', '$27.50', '10%', '$30.00']);
  expect(row(t, '3:00 PM – 11:00 PM')).toEqual(['3:00 PM – 11:00 PM', '5 of 8', '$12.50', '7.5%', '$15.00']);
  expect(row(t, '7:00 AM – 3:00 PM')).toEqual(['7:00 AM – 3:00 PM', '0 of 8', '$0.00', 'None', '$0.00']);
  expect(row(t, '4:00 AM – 12:00 PM')![1]).toBe('2 of 8');
});

it('federal hazard schedule', () => {
  expect(federalHazardTable().rows.map((r) => r[1])).toEqual([...Array(11).fill('25%'), '8%', '8%', '4%']);
});
