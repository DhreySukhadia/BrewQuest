import { applyDecorators } from '@nestjs/common';
import { IsISO8601, IsRFC3339, ValidateBy } from 'class-validator';

const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const EARLIEST = Date.UTC(1900, 0, 1);

/**
 * A date-time with an explicit UTC offset (e.g. `2026-12-23T08:30:00+05:30`) that is not in the
 * future. Five minutes are tolerated for clients whose clock runs ahead.
 */
export const IsPastDateTime = () =>
  applyDecorators(
    IsISO8601({ strict: true }), // rejects impossible dates such as 30 February
    IsRFC3339({ message: '$property must be a date-time with a UTC offset, e.g. ending in Z' }),
    ValidateBy({
      name: 'isPastDateTime',
      validator: {
        validate: (value: unknown) => {
          const time = typeof value === 'string' ? Date.parse(value) : NaN;
          return time >= EARLIEST && time <= Date.now() + FUTURE_TOLERANCE_MS;
        },
        defaultMessage: () => '$property must not be in the future',
      },
    }),
  );
