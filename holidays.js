// Victorian public holidays and government school holidays, shared by the Journal (which days a place is open) and the Family
// board (holiday care). Add each new year's dates here once they're published.
export const PUBLIC = { '2026-11-03': 'Melbourne Cup', '2026-12-25': 'Christmas Day', '2026-12-28': 'Boxing Day holiday', '2027-01-01': "New Year's Day", '2027-01-26': 'Australia Day', '2027-03-08': 'Labour Day', '2027-03-26': 'Good Friday', '2027-03-29': 'Easter Monday', '2027-06-14': "King's Birthday", '2027-11-02': 'Melbourne Cup', '2027-12-27': 'Christmas holiday', '2027-12-28': 'Boxing Day holiday', '2028-01-03': "New Year's Day holiday", '2028-01-26': 'Australia Day' };
// id, title, first day, last day
export const BREAKS = [['summer26', 'Summer holidays', '2026-12-19', '2027-01-27'], ['autumn27', 'Autumn holidays', '2027-03-26', '2027-04-11'], ['winter27', 'Winter holidays', '2027-06-26', '2027-07-11'], ['spring27', 'Spring holidays', '2027-09-18', '2027-10-03'], ['summer27', 'Summer holidays 2027', '2027-12-18', '2028-01-27']];
export const inBreak = (d) => BREAKS.some(([, , from, to]) => d >= from && d <= to);
