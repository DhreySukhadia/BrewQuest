import { ValidateIf } from 'class-validator';

/** Like `@IsOptional()`, but an explicit `null` is validated (and rejected) instead of skipped. */
export const IsOptionalNotNull = () => ValidateIf((_object, value) => value !== undefined);
