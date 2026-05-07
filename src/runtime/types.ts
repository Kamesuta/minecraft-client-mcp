// 将来的に tmux / docker など複数の実行基盤を切り替えるための識別子。
export type RuntimeKind = 'tmux' | 'docker';

// 上位の設定層から runtime factory へ渡す共通オプション。
export type MinecraftClientRuntimeOptions = {
  runtimeKind: RuntimeKind;
  sessionName: string;
  launcherCommand: string;
  workdir: string;
  screenshotsDir: string;
  version: string;
};

export type ScreenshotResult = {
  screenshotPath: string;
  screenshotBase64: string;
  screenshotUrl?: string;
  renderText: string;
  message: string;
  meta?: Record<string, unknown>;
};

export type RuntimeResult = {
  message: string;
  meta?: Record<string, unknown>;
};

export type BatchOperation =
  | { type: 'player_command'; command: string }
  | { type: 'headlessmc_command'; command: string };

export type BatchResult = {
  message: string;
  results: Array<{
    index: number;
    type: BatchOperation['type'];
    ok: boolean;
    message: string;
    meta?: Record<string, unknown>;
  }>;
};

export interface MinecraftClientRuntime {
  launch(): Promise<RuntimeResult>;
  quit(): Promise<RuntimeResult>;
  logs(lines?: number): Promise<RuntimeResult>;
  connect(ip: string): Promise<RuntimeResult>;
  viewAs(player: string): Promise<ScreenshotResult>;
  viewAt(target: { x: number; y: number; z: number; yaw: number; pitch: number }): Promise<ScreenshotResult>;
  playerCommand(command: string): Promise<RuntimeResult>;
  headlessmcCommand(command: string): Promise<RuntimeResult>;
  batchExecute(operations: BatchOperation[]): Promise<BatchResult>;
}
