// ここには副作用のない文字列処理だけを集める。
// transport 差し替えとは独立にテストしやすい単位へ寄せていく。

export function stripSharedPrefix(previous: string, current: string): string {
  if (current.startsWith(previous)) {
    return current.slice(previous.length);
  }

  return current;
}

export function joinNonEmptyOutput(...chunks: string[]): string {
  return chunks
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .join('\n');
}

export function findMatchingLine(output: string, patterns: RegExp[]): string | null {
  const lines = output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (patterns.some((pattern) => pattern.test(line))) {
      return line;
    }
  }

  return null;
}

export function tailLines(output: string, count: number): string {
  return output
    .split('\n')
    .filter(Boolean)
    .slice(-count)
    .join('\n');
}

export function parseConnectTarget(input: string): {
  command: string;
  displayTarget: string;
  host: string;
  port: number | null;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Connection target cannot be empty.');
  }

  // IPv6 は `[]` で囲まれたケースを先に扱う。
  const bracketedIpv6Match = trimmed.match(/^\[(.+)\](?::(\d+))?$/);
  if (bracketedIpv6Match) {
    return buildConnectTarget(bracketedIpv6Match[1], bracketedIpv6Match[2], trimmed);
  }

  const colonCount = [...trimmed].filter((char) => char === ':').length;
  if (colonCount === 1) {
    const [host, port] = trimmed.split(':');
    return buildConnectTarget(host, port, trimmed);
  }

  return buildConnectTarget(trimmed, undefined, trimmed);
}

function buildConnectTarget(host: string, portText: string | undefined, displayTarget: string): {
  command: string;
  displayTarget: string;
  host: string;
  port: number | null;
} {
  const normalizedHost = host.trim();
  if (!normalizedHost) {
    throw new Error(`Invalid connection target: ${displayTarget}`);
  }

  if (portText == null) {
    return {
      command: `connect ${normalizedHost}`,
      displayTarget,
      host: normalizedHost,
      port: null,
    };
  }

  const port = Number.parseInt(portText, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid port in connection target: ${displayTarget}`);
  }

  return {
    command: `connect ${normalizedHost} ${port}`,
    displayTarget,
    host: normalizedHost,
    port,
  };
}

export function extractRenderOutput(output: string): string {
  const lines = output
    .split('\n')
    .map((line) => line.trimEnd());

  const renderLines: string[] = [];
  let collecting = false;

  for (const line of lines) {
    const trimmed = line.trim();

    if (!collecting) {
      if (!trimmed.startsWith('{')) {
        continue;
      }
      collecting = true;
    }

    if (!trimmed.startsWith('{')) {
      break;
    }

    renderLines.push(trimmed);
  }

  return renderLines.join('\n');
}

export function hasHudMarker(renderOutput: string): boolean {
  return renderOutput.includes('XYZ:') || renderOutput.includes('Minecraft ');
}

export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function extractBetweenMarkers(output: string, startMarker: string, endMarker?: string): string {
  const lines = output
    .split('\n')
    .map((line) => line.trimEnd());
  const startIndex = lines.findLastIndex((line) => line.includes(startMarker));
  if (startIndex === -1) {
    return '';
  }

  const linesAfterStart = lines.slice(startIndex + 1);
  if (!endMarker) {
    return linesAfterStart.join('\n');
  }

  const endIndex = linesAfterStart.findIndex((line) => line.includes(endMarker));
  if (endIndex === -1) {
    return '';
  }

  return linesAfterStart.slice(0, endIndex).join('\n');
}

export function extractCommandPayload(output: string, command: string): string {
  const lines = output
    .split('\n')
    .map((line) => line.trimEnd());
  const commandIndex = lines.findIndex((line) => line.trim() === command);
  if (commandIndex === -1) {
    return '';
  }

  return lines
    .slice(commandIndex + 1)
    .filter((line) => !line.includes('__hmc_'))
    .join('\n')
    .trim();
}
