import { formatMessage } from '@core/messages/messages.model';
import { EN_PACKAGE_DESCRIPTIONS } from './package-descriptions.en';

const PLACEHOLDER = /\{\w+\}/;

export function englishPackageDescription(
  styleId: string,
  artifactId: string,
  packagePath: string,
): string | null {
  const entries = EN_PACKAGE_DESCRIPTIONS[styleId] ?? {};
  const exact = Object.hasOwn(entries, packagePath) ? entries[packagePath] : undefined;

  if (exact !== undefined) {
    return formatMessage(exact, { artifactId });
  }

  const segments = packagePath.split('.');
  const reserved = new Set(Object.keys(entries).map((key) => key.split('.')[0]));

  for (const [key, template] of Object.entries(entries)) {
    const pattern = key.split('.');
    const matches =
      pattern.length === segments.length &&
      pattern.every((part, index) =>
        PLACEHOLDER.test(part)
          ? index > 0 || !reserved.has(segments[index])
          : part === segments[index],
      );
    const position = pattern.findIndex((part) => PLACEHOLDER.test(part));
    const value = segments[position];

    if (matches && position >= 0 && value !== undefined) {
      return formatMessage(template, {
        module: value,
        aggregate: value,
        displayName: displayName(value),
      });
    }
  }

  return null;
}

function displayName(segment: string): string {
  return segment
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}
