import {
  parseRollingNumericValue,
  RollingNumber,
} from '@/components/ui/rolling-number';
import type { MotionMode } from '@/lib/types/stash';

interface RollingCurrencyProps {
  value: string;
  motionMode: MotionMode;
  enabled?: boolean;
  className?: string;
}

/**
 * Mechanical directional rolling currency display backed by `<RollingNumber />`.
 * Digits roll vertically in the direction of price change while currency symbols
 * and separators stay anchored, paired with a brief accent highlight pulse.
 */
export function RollingCurrency({
  value,
  motionMode,
  enabled = true,
  className,
}: RollingCurrencyProps) {
  return (
    <RollingNumber
      value={parseRollingNumericValue(value)}
      display={value}
      motionMode={motionMode}
      enabled={enabled}
      flashOnChange
      className={className}
    />
  );
}
