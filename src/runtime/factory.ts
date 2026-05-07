import { TmuxHeadlessMcAdapter } from './tmux-headlessmc.js';
import type { MinecraftClientRuntime, MinecraftClientRuntimeOptions } from './types.js';

export function createMinecraftClientRuntime(
  options: MinecraftClientRuntimeOptions,
): MinecraftClientRuntime {
  // ここで実装選択を一元化しておくと、
  // entrypoint 側は具体クラス名を知らずに済む。
  switch (options.runtimeKind) {
    case 'tmux':
      return new TmuxHeadlessMcAdapter({
        sessionName: options.sessionName,
        launcherCommand: options.launcherCommand,
        workdir: options.workdir,
        screenshotsDir: options.screenshotsDir,
        version: options.version,
      });
    case 'docker':
      // docker 実装は次の段階で差し込む想定。
      // 先に factory に分岐だけ置いておくことで、
      // config と起動経路の責務を安定させる。
      throw new Error('HMC_RUNTIME=docker is not implemented yet.');
    default:
      return assertNever(options.runtimeKind);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unsupported runtime kind: ${value}`);
}
