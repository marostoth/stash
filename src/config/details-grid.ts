/**
 * Column layouts of the Details table. Column 1 (64px) holds the drag handle,
 * checkbox and star. Price is wide enough for a price change badge.
 *
 * Windows of 768px and more follow the board's own width (`@container` in
 * workbench-board), so the Open Tabs sidebar never pushes Price out of sight.
 * A narrow board hides Tags, then Spec, so item names stay readable; smaller windows use `max-md`. Cells
 * are counted from the end of a row. `col-span-5` is the spacer in total rows.
 */
export const DETAILS_GRID_WITH_PRICE_CLASS =
  'grid-cols-[64px_minmax(170px,2.1fr)_minmax(100px,1.15fr)_minmax(92px,0.85fr)_minmax(84px,0.95fr)_74px_138px_54px] max-lg:grid-cols-[64px_minmax(150px,1.9fr)_minmax(92px,1.05fr)_minmax(84px,0.85fr)_72px_124px_54px] max-md:grid-cols-[64px_minmax(120px,1.7fr)_minmax(72px,0.8fr)_68px_98px_50px] md:@max-[904px]:grid-cols-[64px_minmax(150px,1.9fr)_minmax(92px,1.05fr)_minmax(84px,0.85fr)_72px_124px_54px] md:@max-[904px]:[&>.col-span-5]:col-span-4 md:@max-[904px]:[&>:nth-last-child(4):not(.col-span-5)]:hidden md:@max-[754px]:grid-cols-[64px_minmax(120px,1.7fr)_minmax(72px,0.8fr)_72px_124px_50px] md:@max-[754px]:[&>.col-span-5]:col-span-3 md:@max-[754px]:[&>:nth-last-child(6):not(.col-span-5)]:hidden';

export const DETAILS_GRID_CLASS =
  'grid-cols-[64px_minmax(180px,2.2fr)_minmax(110px,1.4fr)_minmax(96px,0.95fr)_minmax(90px,1.1fr)_56px] max-lg:grid-cols-[64px_minmax(160px,2fr)_minmax(100px,1.3fr)_minmax(90px,0.95fr)_56px] max-md:grid-cols-[64px_minmax(140px,1.8fr)_90px_52px] md:@max-[696px]:grid-cols-[64px_minmax(150px,2fr)_minmax(96px,1.3fr)_minmax(84px,0.95fr)_56px] md:@max-[696px]:[&>.col-span-5]:col-span-4 md:@max-[696px]:[&>:nth-last-child(2):not(.col-span-5)]:hidden md:@max-[536px]:grid-cols-[64px_minmax(140px,1.8fr)_90px_52px] md:@max-[536px]:[&>.col-span-5]:col-span-3 md:@max-[536px]:[&>:nth-last-child(4):not(.col-span-5)]:hidden';
