import { buildTakeHomeCsv } from '@/lib/payroll/take-home-content';
import { TAX_YEAR } from '@/lib/payroll/withholding';

// Built once with the site; nothing is computed per request
export const dynamic = 'force-static';

export function GET() {
  return new Response(buildTakeHomeCsv(), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="take-home-pay-by-state-${TAX_YEAR}.csv"`,
      // The page is what should rank, not the file
      'X-Robots-Tag': 'noindex',
    },
  });
}
