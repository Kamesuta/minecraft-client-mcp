// 実行基盤ごとの差分はこの interface に閉じ込める。
// 上位の HeadlessMC ロジックは tmux / docker を意識せず、
// 「セッションを持つ対話的なランタイム」として扱えるようにする。
export type StartSessionOptions = {
  // tmux なら session 名、docker なら container 名などに対応させる想定。
  sessionName: string;
  // ランタイムを開始する作業ディレクトリ。
  workdir: string;
};

export type CaptureOutputOptions = {
  // 末尾から何行分を取得するか。0 以下は全量扱いにしない前提。
  lines: number;
  // tmux の折り返し行を結合したいケースで使う。
  joinWrappedLines?: boolean;
};

export interface RuntimeTransport {
  // 対象セッションが起動済みかを確認する。
  hasSession(sessionName: string): Promise<boolean>;
  // 新しい対話セッションを起動する。
  startSession(options: StartSessionOptions): Promise<void>;
  // セッションを強制終了する。
  terminateSession(sessionName: string): Promise<void>;
  // 対話セッションへ 1 コマンド送る。
  sendCommand(sessionName: string, command: string): Promise<void>;
  // セッションの直近出力を取得する。
  captureOutput(sessionName: string, options: CaptureOutputOptions): Promise<string>;
}
