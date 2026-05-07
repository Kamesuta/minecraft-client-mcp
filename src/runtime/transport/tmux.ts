import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { CaptureOutputOptions, RuntimeTransport, StartSessionOptions } from './types.js';

const execFileAsync = promisify(execFile);

export class TmuxRuntimeTransport implements RuntimeTransport {
  async hasSession(sessionName: string): Promise<boolean> {
    try {
      // `has-session` は存在確認専用。失敗時は exit code 非 0 になる。
      await execFileAsync('tmux', ['has-session', '-t', sessionName]);
      return true;
    } catch {
      return false;
    }
  }

  async startSession(options: StartSessionOptions): Promise<void> {
    // 既に tmux 内から呼ばれていても二重ネストを避けるために関連環境変数を外す。
    const env = { ...process.env };
    delete env.TMUX;
    delete env.TMUX_PANE;

    // まずは空の detached session を立てる。
    // 実際の HeadlessMC 起動コマンドは上位層から sendCommand で流す。
    await execFileAsync(
      'tmux',
      ['new-session', '-d', '-s', options.sessionName, '-c', options.workdir],
      { env },
    );
  }

  async terminateSession(sessionName: string): Promise<void> {
    // 強制終了。graceful shutdown の判断は上位層で行う。
    await execFileAsync('tmux', ['kill-session', '-t', sessionName]);
  }

  async sendCommand(sessionName: string, command: string): Promise<void> {
    // `-l` で文字列をそのまま打ち込み、最後に Enter を送る。
    await execFileAsync('tmux', ['send-keys', '-l', '-t', `${sessionName}:0`, command]);
    await execFileAsync('tmux', ['send-keys', '-t', `${sessionName}:0`, 'C-m']);
  }

  async captureOutput(sessionName: string, options: CaptureOutputOptions): Promise<string> {
    // `capture-pane` の引数は既存実装と同じ挙動にそろえる。
    const args = ['capture-pane', '-t', `${sessionName}:0`, '-p'];
    if (options.joinWrappedLines) {
      args.splice(1, 0, '-J');
    }
    if (options.lines > 0) {
      args.push('-S', `-${options.lines}`);
    }

    const { stdout } = await execFileAsync('tmux', args);
    return stdout;
  }
}
