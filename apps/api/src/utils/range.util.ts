import { ValidateBy, type ValidationArguments } from 'class-validator';

/** Refuses an end that comes before the start. Either may be left out. */
export function IsNotBefore(start: string) {
  return ValidateBy({
    name: 'isNotBefore',
    validator: {
      validate: (end: number | string, args?: ValidationArguments) => {
        const from = (args?.object as Record<string, typeof end>)[start];
        return from === undefined || end >= from;
      },
      defaultMessage: (args?: ValidationArguments) =>
        `${args?.property} must not be before ${start}`,
    },
  });
}
